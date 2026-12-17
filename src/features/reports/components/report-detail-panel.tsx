'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { fetchReportDetail, startReport, submitReport, submitWithEvidence } from '@/features/reports/api';
import { ApiError } from '@/lib/api';
import { withTokenRefresh } from '@/lib/client-session';
import { ReportDetail, STATUS_LABEL, ReportPhoto } from '../types';
import { MapPin, ThumbsUp, Send, Play, AlertCircle } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ReportPhotos } from './report-photos';
import { ValidatorSearch } from './validator-search';
import { Verifier } from '@/features/reports/api';
import { ReportTimeline } from './report-timeline';
import { InternalNoteForm } from './internal-note-form';
import { RerouteDialog } from './reroute-dialog';
import { MAX_UPLOAD_BYTES, mb, prepareEvidencePhoto } from '../image';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export function ReportDetailPanel({ reportCode, onClose }: { reportCode: string; onClose?: () => void }) {
  const { data: session, update } = useSession();
  const router = useRouter();
  const [report, setReport] = useState<ReportDetail | null>(null);
  const [loading, setLoading] = useState(true);

  // Submission states
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [validator, setValidator] = useState<Verifier | null>(null);
  const [submitNote, setSubmitNote] = useState('');
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [evidenceCaption, setEvidenceCaption] = useState('');
  const [preparingPhoto, setPreparingPhoto] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function refreshToken(): Promise<string | null> {
    const newSession = await update({ refreshAccessToken: true });
    if (newSession?.error === 'RefreshAccessTokenError') return null;
    return newSession?.accessToken ?? null;
  }

  async function loadReport(token: string, opts: { silent?: boolean } = {}) {
    // Refresh latar (setelah submit) tidak boleh menampilkan skeleton —
    // kalau tidak, modal ikut ter-unmount di tengah proses.
    if (!opts.silent) setLoading(true);
    try {
      const data = await withTokenRefresh(token, refreshToken, (t) => fetchReportDetail(t, reportCode));
      setReport(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        toast.error('Sesi berakhir. Silakan masuk kembali.');
      } else {
        console.error('[reports] gagal memuat detail laporan:', reportCode, err);
      }
    } finally {
      if (!opts.silent) setLoading(false);
    }
  }

  useEffect(() => {
    const token = session?.accessToken;
    if (!token) return;
    // Dimuat di mikro-task, bukan langsung di badan effect: setState sinkron di
    // dalam effect memicu render berantai (react-hooks/set-state-in-effect).
    let active = true;
    void Promise.resolve().then(() => {
      if (active) loadReport(token);
    });
    return () => {
      active = false;
    };
  }, [reportCode, session?.accessToken, update]);

  const handleStart = async () => {
    if (!session?.accessToken) return;
    setLoading(true);
    try {
      await withTokenRefresh(session.accessToken, refreshToken, (t) => startReport(t, reportCode));
      toast.success('Penanganan laporan dimulai');
      // Tutup panel dulu agar daftar kembali penuh; lalu segarkan daftar supaya
      // laporan yang sudah "Sedang Ditangani" hilang dari tab "Laporan Masuk".
      onClose?.();
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal memulai penanganan');
      setLoading(false);
    }
  };


  const handlePickPhoto = async (picked: File | null) => {
    if (!picked) {
      setEvidenceFile(null);
      return;
    }
    setPreparingPhoto(true);
    try {
      const { file, note } = await prepareEvidencePhoto(picked);
      if (file.size > MAX_UPLOAD_BYTES) {
        setEvidenceFile(null);
        toast.error(`Ukuran foto ${mb(file.size)} melebihi batas ${mb(MAX_UPLOAD_BYTES)}.`);
        return;
      }
      setEvidenceFile(file);
      if (note) toast.success(note);
    } catch {
      setEvidenceFile(picked);
    } finally {
      setPreparingPhoto(false);
    }
  };

  // Error states for form validation
  const [errors, setErrors] = useState<{ photo?: string; validator?: string; note?: string }>({});

  const requiresEvidence = report?.category?.requires_evidence ?? false;

  // Buka modal dengan formulir dalam keadaan kosong — apa pun isian sebelumnya.
  const openSubmitDialog = () => {
    setValidator(null);
    setSubmitNote('');
    setEvidenceFile(null);
    setEvidenceCaption('');
    setErrors({});
    setSubmitDialogOpen(true);
  };

  const handleSubmitToValidator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.accessToken || !report) return;

    const selfEmail = (session?.user?.email ?? "").trim().toLowerCase();
    const selfName = (session?.user?.name ?? "").trim().toLowerCase();
    const isSelfSelected = Boolean(
      validator &&
        ((selfEmail && (validator.email ?? "").trim().toLowerCase() === selfEmail) ||
          (selfName && (validator.name ?? "").trim().toLowerCase() === selfName)),
    );

    // Validasi — foto bukti hanya wajib untuk kategori fisik (requires_evidence).
    const newErrors = {
      photo: requiresEvidence && !evidenceFile ? 'Foto bukti wajib diunggah.' : undefined,
      validator: !validator
        ? 'Verifikator wajib dipilih.'
        : isSelfSelected
          ? 'Anda tidak dapat menunjuk diri sendiri sebagai pemeriksa.'
          : undefined,
      note: !submitNote.trim() ? 'Catatan penanganan wajib diisi.' : undefined,
    };
    setErrors(newErrors);

    if (Object.values(newErrors).some((err) => err !== undefined)) {
      toast.error('Mohon lengkapi formulir.');
      return;
    }

    // Clear errors if valid
    setErrors({});

    try {
      setSubmitting(true);

      await withTokenRefresh(session.accessToken, refreshToken, async (t) => {
        if (evidenceFile) {
          // Unggah bukti lalu serahkan lewat satu jalur bersama — lihat submitWithEvidence().
          await submitWithEvidence(t, report.code, {
            verifierId: validator!.id,
            verifierNip: validator!.nip ?? undefined,
            note: submitNote,
            file: evidenceFile,
            caption: evidenceCaption,
          });
        } else {
          // Aspirasi (tanpa requires_evidence) boleh tanpa foto bukti.
          await submitReport(t, report.code, {
            verifier_id: validator!.id,
            verifier_nip: validator!.nip ?? undefined,
            body: submitNote.trim(),
          });
        }
      });

      toast.success('Laporan berhasil diserahkan ke Kabid');
      setSubmitDialogOpen(false);
      router.refresh();
      const nextToken = (await refreshToken()) ?? session.accessToken;
      await loadReport(nextToken, { silent: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menyerahkan laporan ke Kabid');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading)
    return (
      <div className="p-6">
        <Skeleton className="h-64 w-full" />
      </div>
    );
  if (!report) return <div className="p-6 text-gray-400">Laporan tidak ditemukan</div>;

  const statusLabel = STATUS_LABEL[report.status] ?? report.status;
  const location = report.location;
  const hasCoords = typeof location?.latitude === 'number' && typeof location?.longitude === 'number';
  const mapsUrl = hasCoords
    ? `https://www.google.com/maps/search/?api=1&query=${location.latitude},${location.longitude}`
    : location?.address
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(location.address)}`
      : null;
  const locationLabel = location?.address ?? 'Ponorogo';

  return (
    <div className="flex flex-col">
      {/* Header */}
      <div className="flex justify-between items-center mb-3">
        <span className="text-xs font-medium text-gray-400 font-mono">{report.code}</span>
      </div>

      {/* Title & Meta */}
      <h2 className="text-lg font-bold text-gray-900 mb-2 leading-snug">{report.title}</h2>
      <div className="flex items-center gap-4 text-[13px] text-gray-500 mb-4">
        {mapsUrl ? (
          <a
            href={mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-1.5 hover:text-brand-dark hover:underline underline-offset-2"
            aria-label={`Buka lokasi di Google Maps: ${locationLabel}`}
            title="Buka di Google Maps"
          >
            <MapPin className="size-4 text-gray-400" />
            {locationLabel}
          </a>
        ) : (
          <span className="flex items-center gap-1.5">
            <MapPin className="size-4 text-gray-400" />
            {locationLabel}
          </span>
        )}
        <span className="flex items-center gap-1.5">
          <ThumbsUp className="size-4 text-gray-400" />
          {report.support_count} warga mendukung
        </span>
      </div>

      {/* Status Badge */}
      {/* <div className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-600 text-xs font-bold px-3 py-1.5 rounded-full border border-blue-200 self-start mb-6">
        <div className="w-1.5 h-1.5 rounded-full bg-blue-500"></div>
        {statusLabel}
      </div> */}

      {/* Ubah Status */}
      <div className="mb-5">
        <Label className="block text-sm font-semibold text-gray-700 mb-2">Status Laporan</Label>
        <div className="flex rounded-lg border border-gray-300 overflow-hidden text-sm">
          {[
            { value: 'dispatched', label: 'Laporan Masuk' },
            { value: 'in_progress', label: 'Sedang Ditangani' },
            { value: 'awaiting_verification', label: 'Menunggu Pemeriksaan' },
            { value: 'resolved', label: 'Selesai' },
          ].map((tab) => (
            <button
              key={tab.value}
              className={cn(
                'flex-1 py-2 text-center text-[11px] font-medium transition-colors',
                report.status === tab.value ? 'bg-brand-dark text-white' : 'bg-white text-gray-600 hover:bg-gray-50 border-l border-gray-300 first:border-l-0',
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Tanggapan */}
      {/* {report.status !== 'dispatched' && ( */}
      <div className="mb-5 flex-1 flex flex-col">
        <Label className="block text-sm font-semibold text-gray-700 mb-2">Isi Laporan Warga</Label>
        <div className="w-full flex-1 bg-white border border-gray-300 rounded-lg p-3 text-sm text-gray-700 focus:outline-none focus:border-brand-dark resize-none min-h-[100px]">{report.description}</div>
      </div>
      {/* )} */}

      {/* Foto warga, lalu foto bukti yang diunggah petugas setelah laporan
          diserahkan ke Kabid. Server mengirim foto itu dengan kind "evidence". */}
      <div className="mb-6">
        <ReportPhotos photos={report.photos} kind="warga" />
      </div>
      {(report.status === 'awaiting_verification' || report.status === 'resolved') && (
        <div className="mb-6">
          <ReportPhotos photos={report.photos} kind="evidence" />
        </div>
      )}

      {/* Linimasa dan catatan internal — sama dengan tampilan penuh. Panel ini
          yang dibuka dari menu Laporan Warga, jadi tanpa keduanya admin OPD
          tidak pernah melihat riwayat maupun dapat berkoordinasi. */}
      <div className="mb-6">
        <ReportTimeline timeline={report.timeline} opdName={report.opd_name} />
      </div>
      {session?.accessToken && report.status !== 'resolved' && report.status !== 'rejected' && (
        <div className="mb-6">
          <InternalNoteForm
            token={session.accessToken}
            reportCode={report.code}
            onSaved={() => session.accessToken && loadReport(session.accessToken, { silent: true })}
          />
        </div>
      )}

      {/* Action */}
      {report.status === 'dispatched' && (
        <div className="mt-auto">
          <Button onClick={handleStart} disabled={loading} className="w-full bg-brand-dark hover:bg-brand-active text-white font-bold py-5 cursor-pointer rounded-lg flex justify-center items-center gap-2 mb-3">
            <Play className="size-4" />
            Mulai Penanganan
          </Button>
        </div>
      )}
      {report.status === 'in_progress' && (
        <div className="mt-auto">
          <Button onClick={openSubmitDialog} disabled={loading} className="w-full bg-brand-dark hover:bg-brand-active text-white font-bold py-5 cursor-pointer rounded-lg flex justify-center items-center gap-2 mb-3">
            <Send className="size-4" />
            Serahkan ke Kabid
          </Button>
        </div>
      )}
      {/* Laporan salah tujuan — hanya sebelum diserahkan ke Kabid (aturan
          server). Dulu hanya ada di tampilan penuh /verification, sehingga
          admin OPD yang bekerja dari Laporan Warga tidak pernah menemukannya. */}
      {session?.accessToken && (report.status === 'dispatched' || report.status === 'in_progress') && (
        <RerouteDialog
          token={session.accessToken}
          reportCode={report.code}
          currentOpdName={report.opd_name}
          onRerouted={onClose}
          className="w-full mb-3"
        />
      )}

      {/* Dialog for Submit */}
      <Dialog
        open={submitDialogOpen}
        onOpenChange={(open) => {
          setSubmitDialogOpen(open);
          if (!open) {
            setValidator(null);
            setEvidenceFile(null);
            setEvidenceCaption('');
                    setErrors({});
          }
        }}
      >
        <DialogContent className="sm:max-w-lg rounded-2xl border-0 shadow-2xl p-0 overflow-hidden" onOpenAutoFocus={(e) => e.preventDefault()} onInteractOutside={(e) => e.preventDefault()} onEscapeKeyDown={(e) => e.preventDefault()}>
          <DialogHeader className="p-6 pb-2 border-b">
            <DialogTitle className="text-xl text-brand-dark">Serahkan ke Kabid</DialogTitle>
            <DialogDescription>Lengkapi data penanganan untuk verifikasi Kabid.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitToValidator} className="px-4 pt-0 pb-4 space-y-4">
            {requiresEvidence && (
              <div className="flex items-center gap-2 text-xs text-amber-700 bg-amber-50 p-3 rounded-lg border border-amber-200">
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  Kategori laporan ini bersifat fisik dan <strong>wajib</strong> menyertakan foto bukti.
                </span>
              </div>
            )}
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-700">
                Foto Bukti Penanganan {!requiresEvidence && <span className="font-normal text-muted-foreground">(Opsional)</span>}
              </Label>
              <div className="relative flex items-center border border-input rounded-lg overflow-hidden bg-background h-11">
                <input
                  type="file"
                  id="evidence-file"
                  className="hidden"
                  accept="image/*"
                  disabled={preparingPhoto}
                  onChange={(e) => {
                    void handlePickPhoto(e.target.files?.[0] ?? null);
                    if (e.target.files?.[0]) setErrors((prev) => ({ ...prev, photo: undefined }));
                  }}
                />
                <label htmlFor="evidence-file" className="flex h-full w-full cursor-pointer items-center justify-between px-3 text-sm text-muted-foreground hover:bg-muted/50">
                  <span className="truncate">{evidenceFile ? evidenceFile.name : 'Pilih berkas foto...'}</span>
                  <span className="bg-muted px-3 py-1 rounded-md text-xs font-medium text-foreground">Pilih</span>
                </label>
              </div>
              {preparingPhoto && <p className="text-xs text-muted-foreground">Menyiapkan foto…</p>}
              {evidenceFile && !preparingPhoto && (
                <p className="text-xs text-muted-foreground">
                  Siap diunggah: {evidenceFile.name} ({mb(evidenceFile.size)})
                </p>
              )}
              {errors.photo && <p className="text-xs text-destructive">{errors.photo}</p>}
            </div>
            <div className="space-y-2">
              <Label htmlFor="evidence-caption" className="text-sm font-semibold text-gray-700">
                Keterangan Foto <span className="font-normal text-muted-foreground">(Opsional)</span>
              </Label>
              <Input
                id="evidence-caption"
                maxLength={500}
                placeholder="Contoh: Perbaikan jalan berlubang selesai..."
                value={evidenceCaption}
                onChange={(e) => setEvidenceCaption(e.target.value)}
                className="rounded-lg"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-700">Verifikator</Label>
              <ValidatorSearch
                key={submitDialogOpen ? `open-${report.code}` : 'closed'}
                value={validator}
                token={session?.accessToken ?? ''}
                reportCode={report.code}
                excludeEmail={session?.user?.email}
                excludeName={session?.user?.name}
                onChange={(v) => {
                  setValidator(v);
                  if (v) setErrors((prev) => ({ ...prev, validator: undefined }));
                }}
              />
              {errors.validator && <p className="text-xs text-destructive">{errors.validator}</p>}
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-700">Catatan Penanganan</Label>
              <Textarea
                placeholder="Tuliskan hasil tindak lanjut..."
                value={submitNote}
                maxLength={2000}
                onChange={(e) => {
                  setSubmitNote(e.target.value);
                  if (e.target.value.trim()) setErrors((prev) => ({ ...prev, note: undefined }));
                }}
                className="rounded-lg min-h-[100px]"
              />
              {errors.note && <p className="text-xs text-destructive">{errors.note}</p>}
            </div>
            <DialogFooter className="p-6 pt-2 border-t">
              <Button type="button" variant="outline" onClick={() => setSubmitDialogOpen(false)} disabled={submitting} className="rounded-lg cursor-pointer">
                Batal
              </Button>
              <Button type="submit" disabled={submitting || preparingPhoto} className="rounded-lg bg-brand-dark hover:bg-brand-active text-white cursor-pointer">
                {submitting ? 'Mengirim...' : 'Serahkan'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
