'use client';

import { useEffect, useState } from 'react';
import { useSession } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { fetchReportDetail, startReport, uploadEvidence, submitReport, EvidenceUploadError } from '@/features/reports/api';
import { ApiError } from '@/lib/api';
import { ReportDetail, STATUS_LABEL, ReportPhoto } from '../types';
import { Badge } from '@/components/ui/badge';
import { MapPin, ThumbsUp, AlertTriangle, Camera, Send, ChevronDown, Play, AlertCircle, CheckCircle2, X } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { ReportPhotos } from './report-photos';
import { ValidatorSearch } from './validator-search';
import { Verifier } from '@/features/reports/api';
import { MAX_UPLOAD_BYTES, mb, prepareEvidencePhoto } from '../image';
import { cn } from '@/lib/utils';
import { toast } from 'sonner';

export function ReportDetailPanel({ reportCode }: { reportCode: string }) {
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
  const [uploadedEvidence, setUploadedEvidence] = useState<ReportPhoto | null>(null);

  async function loadReport(token: string, opts: { silent?: boolean } = {}) {
    // Refresh latar (setelah submit) tidak boleh menampilkan skeleton —
    // kalau tidak, modal ikut ter-unmount di tengah proses.
    if (!opts.silent) setLoading(true);
    try {
      const data = await fetchReportDetail(token, reportCode);
      setReport(data);
    } catch (err) {
      if (err instanceof ApiError && err.status === 401) {
        const newSession = await update();
        if (newSession?.accessToken) {
          const data = await fetchReportDetail(newSession.accessToken, reportCode);
          setReport(data);
        } else {
          console.error('[reports] sesi gagal disegarkan, pengguna harus masuk ulang.');
        }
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
      await startReport(session.accessToken, reportCode);
      toast.success('Penanganan laporan dimulai');
      router.refresh();
      await loadReport(session.accessToken);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal memulai penanganan');
      setLoading(false);
    }
  };

  const handleStatusChange = async (newStatus: string) => {
    if (!session?.accessToken) return;
    // For now we only handle "submit to kabid" via the dialog as per previous requirements.
    // If other status changes are direct, implement here.
    if (newStatus === 'awaiting_verification') {
      openSubmitDialog();
    }
  };

  const statusOptions = [
    { value: 'dispatched', label: 'Laporan Masuk' },
    { value: 'in_progress', label: 'Sedang Ditangani' },
    { value: 'awaiting_verification', label: 'Menunggu Pemeriksaan' },
    { value: 'resolved', label: 'Selesai' },
  ];

  const handlePickPhoto = async (picked: File | null) => {
    setUploadedEvidence(null);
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

  // Buka modal dengan formulir dalam keadaan kosong — apa pun isian sebelumnya.
  const openSubmitDialog = () => {
    setValidator(null);
    setSubmitNote('');
    setEvidenceFile(null);
    setEvidenceCaption('');
    setUploadedEvidence(null);
    setErrors({});
    setSubmitDialogOpen(true);
  };

  const handleSubmitToValidator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!session?.accessToken || !report) return;

    // Validation
    const newErrors = {
      photo: !evidenceFile ? 'Foto bukti wajib diunggah.' : undefined,
      validator: !validator ? 'Verifikator wajib dipilih.' : undefined,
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

      // Unggah foto bukti, dan simpan URL-nya agar Kabid bisa membukanya.
      const uploadEvidencePhoto = async () => {
        const updated = await uploadEvidence(
          report.code,
          evidenceFile!,
          evidenceCaption,
        );
        const evidencePhotos = (updated?.photos ?? []).filter(
          (photo) => photo.kind === 'evidence' && photo.url,
        );
        setUploadedEvidence(evidencePhotos[evidencePhotos.length - 1] ?? null);
      };

      let submitted = false;

      if (evidenceFile) {
        try {
          // ⚠️ Gagal unggah MEMBATALKAN serah-terima — jangan diteruskan. Foto
          // bukti satu-satunya barang yang dilihat Kabid; laporan tanpa bukti
          // membuat Kabid memeriksa kosong dan petugas baru tahu setelah selesai.
          await uploadEvidencePhoto();
        } catch (uploadError) {
          // ⚠️ Kuirk backend lama: foto bukti ditempelkan ke tanggapan TERAKHIR
          // petugas. Laporan contoh — atau laporan yang belum pernah disentuh
          // petugas ini — tidak punya tanggapan itu, sehingga backend menjawab
          // 500. Serahkan DULU (submit membuat tanggapan), lalu ulangi unggahan.
          // Kegagalan lain tetap membatalkan serah-terima seperti semula.
          if (
            uploadError instanceof EvidenceUploadError &&
            uploadError.code === 'evidence_anchor_missing'
          ) {
            await submitReport(session.accessToken, report.code, {
              verifier_id: validator!.id,
            });
            submitted = true;
            try {
              await uploadEvidencePhoto();
            } catch (retryError) {
              setUploadedEvidence(null);
              const reason =
                retryError instanceof Error ? retryError.message : 'tidak diketahui';
              throw new Error(
                `Laporan sudah diserahkan, tetapi foto bukti gagal diunggah (${reason}).`,
              );
            }
          } else {
            setUploadedEvidence(null);
            const reason =
              uploadError instanceof Error ? uploadError.message : 'tidak diketahui';
            throw new Error(
              `Foto bukti gagal diunggah (${reason}). Laporan belum diserahkan.`,
            );
          }
        }
      }

      if (!submitted) {
        await submitReport(session.accessToken, report.code, { verifier_id: validator!.id });
      }
      toast.success('Laporan berhasil diserahkan ke Kabid');
      setSubmitDialogOpen(false);
      router.refresh();
      await loadReport(session.accessToken, { silent: true });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menyerahkan laporan ke Kabid');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading)
    return (
      <div className="p-6">
        <Skeleton className="h-full w-full" />
      </div>
    );
  if (!report) return <div className="p-6 text-gray-400">Laporan tidak ditemukan</div>;

  const statusLabel = STATUS_LABEL[report.status] ?? report.status;

  return (
    <div className="flex flex-col h-full overflow-y-auto">
      {/* Header */}
      <div className="flex justify-between items-center mb-3">
        <span className="text-xs font-medium text-gray-400 font-mono">{report.code}</span>
      </div>

      {/* Title & Meta */}
      <h2 className="text-lg font-bold text-gray-900 mb-2 leading-snug">{report.title}</h2>
      <div className="flex items-center gap-4 text-[13px] text-gray-500 mb-4">
        <span className="flex items-center gap-1.5">
          <MapPin className="size-4 text-gray-400" />
          {report.location?.address ?? 'Ponorogo'}
        </span>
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

      {/* Foto Bukti */}
      <div className="mb-6">
        <ReportPhotos photos={report.photos} kind="warga" />
      </div>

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

      {/* Dialog for Submit */}
      <Dialog open={submitDialogOpen} onOpenChange={setSubmitDialogOpen}>
        <DialogContent 
          className="sm:max-w-lg rounded-2xl border-0 shadow-2xl p-0 overflow-hidden"
          onOpenAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => e.preventDefault()}
          onEscapeKeyDown={(e) => e.preventDefault()}
        >
          <DialogHeader className="p-6 pb-2 border-b">
            <DialogTitle className="text-xl text-brand-dark">Serahkan Laporan</DialogTitle>
            <DialogDescription>Lengkapi data penanganan untuk verifikasi Kabid.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitToValidator} className="px-4 pt-0 pb-4 space-y-4">
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-700">Foto Bukti Penanganan</Label>
              <div className="relative flex items-center border border-input rounded-lg overflow-hidden bg-background h-11">
                <input
                  type="file"
                  id="evidence-file"
                  className="hidden"
                  accept="image/*"
                  disabled={preparingPhoto}
                  onChange={(e) => {
                    void handlePickPhoto(e.target.files?.[0] ?? null);
                    if (e.target.files?.[0]) setErrors(prev => ({ ...prev, photo: undefined }));
                  }}
                />
                <label
                  htmlFor="evidence-file"
                  className="flex h-full w-full cursor-pointer items-center justify-between px-3 text-sm text-muted-foreground hover:bg-muted/50"
                >
                  <span className="truncate">
                    {evidenceFile ? evidenceFile.name : 'Pilih berkas foto...'}
                  </span>
                  <span className="bg-muted px-3 py-1 rounded-md text-xs font-medium text-foreground">
                    Pilih
                  </span>
                </label>
              </div>
              {errors.photo && <p className="text-xs text-destructive">{errors.photo}</p>}
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-700">Kepala Bidang (Kabid) Verifikator</Label>
              <ValidatorSearch 
                value={validator} 
                token={session?.accessToken ?? ''} 
                reportCode={report.code} 
                onChange={(v) => {
                    setValidator(v);
                    if (v) setErrors(prev => ({ ...prev, validator: undefined }));
                }} 
              />
              {errors.validator && <p className="text-xs text-destructive">{errors.validator}</p>}
            </div>
            <div className="space-y-2">
              <Label className="text-sm font-semibold text-gray-700">Catatan Penanganan</Label>
              <Textarea 
                placeholder="Tuliskan hasil tindak lanjut..." 
                value={submitNote} 
                onChange={(e) => {
                    setSubmitNote(e.target.value);
                    if (e.target.value.trim()) setErrors(prev => ({ ...prev, note: undefined }));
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
