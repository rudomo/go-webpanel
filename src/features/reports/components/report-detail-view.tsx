'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { ReportDetail, ReportPhoto, STATUS_LABEL } from '../types';
import { startReport, submitWithEvidence, submitReport, approveReport, rejectReport, type Verifier } from '../api';
import { withTokenRefresh } from '@/lib/client-session';
import { MAX_UPLOAD_BYTES, mb, prepareEvidencePhoto } from '../image';
import { formatDate } from '@/lib/format';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { toast } from 'sonner';
import { Play, Send, MapPin, User, Calendar, AlertCircle, ShieldCheck, CheckCircle2, Undo2, X } from 'lucide-react';
import { ReportPhotos } from './report-photos';
import { ReportTimeline } from './report-timeline';
import { InternalNoteForm } from './internal-note-form';
import { RerouteDialog } from './reroute-dialog';
import { ValidatorSearch } from './validator-search';

type ReportDetailViewProps = {
  report: ReportDetail;
  token: string;
  viewerEmail: string | null;
  viewerName: string | null;
  canVerify: boolean;
};

export function ReportDetailView({ report, token, viewerEmail, viewerName, canVerify }: ReportDetailViewProps) {
  const router = useRouter();
  const { data: session, update } = useSession();
  const [loading, setLoading] = useState(false);

  const activeToken = session?.accessToken ?? token;
  const refreshToken = async (): Promise<string | null> => {
    const newSession = await update({ refreshAccessToken: true });
    if (newSession?.error === 'RefreshAccessTokenError') return null;
    return newSession?.accessToken ?? null;
  };

  // Form states
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [evidenceCaption, setEvidenceCaption] = useState('');
  const [submitNote, setSubmitNote] = useState('');
  const [validator, setValidator] = useState<Verifier | null>(null);
  const [submitDialogOpen, setSubmitDialogOpen] = useState(false);
  const [uploadedEvidence, setUploadedEvidence] = useState<ReportPhoto | null>(null);
  const [preparingPhoto, setPreparingPhoto] = useState(false);

  const statusLabel = STATUS_LABEL[report.status] ?? report.status;
  const requiresEvidence = report.category?.requires_evidence ?? false;
  const hasTimeline = (report.timeline?.length ?? 0) > 0;
  const showPicPhotos = report.status === 'awaiting_verification' || report.status === 'resolved' || report.status === 'in_progress';

  // Opsi B: Ijinkan verifikasi jika user adalah verifikator yang ditunjuk di laporan
  const isAssignedVerifier = Boolean(report.verifier_name) && Boolean(viewerName) && report.verifier_name === viewerName;
  const effectiveCanVerify = canVerify || isAssignedVerifier;

  const handleStart = async () => {
    try {
      setLoading(true);
      await withTokenRefresh(activeToken, refreshToken, (t) => startReport(t, report.code));
      toast.success('Penanganan laporan dimulai');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal memulai penanganan');
    } finally {
      setLoading(false);
    }
  };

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

  const handleSubmitToValidator = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requiresEvidence && !evidenceFile) {
      toast.error('Kategori ini wajib menyertakan foto bukti penanganan.');
      return;
    }
    const selfEmail = (viewerEmail ?? "").trim().toLowerCase();
    const selfName = (viewerName ?? "").trim().toLowerCase();
    const isSelfSelected = Boolean(
      validator &&
        ((selfEmail && (validator.email ?? "").trim().toLowerCase() === selfEmail) ||
          (selfName && (validator.name ?? "").trim().toLowerCase() === selfName)),
    );
    if (!submitNote.trim() || !validator) {
      toast.error('Catatan tanggapan dan verifikator wajib diisi.');
      return;
    }
    if (isSelfSelected) {
      toast.error('Anda tidak dapat menunjuk diri sendiri sebagai pemeriksa.');
      return;
    }

    try {
      setLoading(true);
      await withTokenRefresh(activeToken, refreshToken, async (t) => {
        if (evidenceFile) {
          // Unggah + serahkan lewat satu jalur bersama — lihat submitWithEvidence().
          try {
            const { photo } = await submitWithEvidence(t, report.code, {
              verifierId: validator.id,
              verifierNip: validator.nip ?? undefined,
              note: submitNote,
              file: evidenceFile,
              caption: evidenceCaption,
            });
            setUploadedEvidence(photo);
          } catch (error) {
            setUploadedEvidence(null);
            throw error;
          }
        } else {
          // Aspirasi (tanpa requires_evidence) boleh tanpa foto bukti.
          await submitReport(t, report.code, {
            verifier_id: validator.id,
            verifier_nip: validator.nip ?? undefined,
            body: submitNote.trim(),
          });
        }
      });
      toast.success('Laporan berhasil diserahkan ke Kabid');
      setSubmitNote('');
      setValidator(null);
      setEvidenceFile(null);
      setEvidenceCaption('');
      setSubmitDialogOpen(false);
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menyerahkan laporan ke Kabid');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={`${hasTimeline ? 'max-w-7xl' : 'max-w-5xl'} mx-auto pb-12`}>
      <div className={hasTimeline ? 'grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6' : 'space-y-6'}>
        {/* Kolom kiri — urutan tampil 1 sampai 8 */}
        <div className="space-y-6">
          {/* 0. Konfirmasi unggah — modal menutup sendiri setelah serah-terima,
              jadi tautan fotonya(dictai) di sini agar tidak hilang. */}
          {uploadedEvidence?.url && (
            <div className="flex items-start gap-3 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 shadow-xs dark:border-emerald-900 dark:bg-emerald-950/40">
              <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <div className="min-w-0 flex-1 space-y-1">
                <p className="text-sm font-semibold text-emerald-900 dark:text-emerald-200">Foto bukti penanganan berhasil diunggah</p>
                <a href={uploadedEvidence.url} target="_blank" rel="noopener noreferrer" className="block truncate font-mono text-xs text-emerald-800 underline underline-offset-2 dark:text-emerald-300" title={uploadedEvidence.url}>
                  {uploadedEvidence.url}
                </a>
              </div>
              <button type="button" onClick={() => setUploadedEvidence(null)} className="rounded-lg p-1 text-emerald-700 hover:bg-emerald-100 dark:text-emerald-300 dark:hover:bg-emerald-900" aria-label="Tutup konfirmasi unggah foto bukti">
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          )}
          {/* 1. Kartu Informasi Utama */}
          <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
              <div className="space-y-1">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm font-semibold text-primary">{report.code}</span>
                  <Badge
                    variant={['dispatched', 'in_progress', 'awaiting_verification'].includes(report.status) ? 'outline' : 'secondary'}
                    className={`font-medium ${
                      report.status === 'dispatched'
                        ? 'border-red-300 bg-red-50 text-red-700 dark:border-red-700 dark:bg-red-950/50 dark:text-red-300'
                        : report.status === 'in_progress'
                          ? 'border-yellow-300 bg-yellow-50 text-yellow-700 dark:border-yellow-700 dark:bg-yellow-950/50 dark:text-yellow-300'
                          : report.status === 'awaiting_verification'
                            ? 'border-amber-700 bg-amber-100 text-amber-800 dark:border-amber-600 dark:bg-amber-950/60 dark:text-amber-300'
                            : ''
                    }`}
                  >
                    {statusLabel}
                  </Badge>
                </div>
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">{report.title}</h1>
                {report.category?.name && (
                  <span className="text-xs font-medium px-2.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800">{report.category.name}</span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                {/* Tombol Aksi Cepat */}
                {report.status === 'dispatched' && (
                  <Button onClick={handleStart} disabled={loading} className="gap-2 rounded-xl h-11 px-6 shadow-sm cursor-pointer">
                    <Play className="size-4 fill-current" aria-hidden="true" />
                    Mulai Tangani
                  </Button>
                )}
                {report.status === 'in_progress' && (
                  <Button onClick={() => setSubmitDialogOpen(true)} disabled={loading} className="gap-2 rounded-xl h-11 px-6 shadow-sm cursor-pointer">
                    <Send className="size-4" aria-hidden="true" />
                    Serahkan ke Kabid
                  </Button>
                )}
                {/* Laporan salah tujuan — hanya sebelum diserahkan ke Kabid (aturan server). */}
                {(report.status === 'dispatched' || report.status === 'in_progress') && <RerouteDialog token={token} reportCode={report.code} currentOpdName={report.opd_name} />}
              </div>
            </div>

            {/* Grid Meta Info */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div className="flex items-start gap-3 rounded-xl bg-muted/40 p-4 border">
                <User className="size-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs text-muted-foreground font-medium">Pelapor</p>
                  <p className="font-semibold text-foreground mt-0.5">{report.is_anonymous ? 'Anonim' : (report.reporter_name ?? 'Anonim')}</p>
                  {report.reporter_phone && <p className="text-xs text-muted-foreground">{report.reporter_phone}</p>}
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl bg-muted/40 p-4 border">
                <MapPin className="size-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs text-muted-foreground font-medium">Lokasi Kejadian</p>
                  {report.location?.latitude != null && report.location?.longitude != null ? (
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${report.location.latitude},${report.location.longitude}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-primary hover:underline mt-0.5 inline-block"
                      title="Buka di Google Maps"
                    >
                      {report.location.latitude}, {report.location.longitude}
                    </a>
                  ) : (
                    <p className="font-semibold text-foreground mt-0.5">{report.location?.address ?? '-'}</p>
                  )}
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-xl bg-muted/40 p-4 border">
                <Calendar className="size-5 text-primary shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="text-xs text-muted-foreground font-medium">Batas Waktu (SLA)</p>
                  <p className="font-semibold text-foreground mt-0.5">{report.sla?.due_at ? formatDate(report.sla.due_at) : 'Tidak ada batas'}</p>
                </div>
              </div>
            </div>

            {/* Banner: Menunggu Verifikasi */}
            {/* {report.status === 'awaiting_verification' && (
              <div className="rounded-2xl border border-blue-200 bg-blue-50 dark:border-blue-800 dark:bg-blue-950/40 p-5 flex items-start gap-3">
                <Clock className="size-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-semibold text-blue-800 dark:text-blue-300">Menunggu Verifikasi Kabid</p>
                  <p className="text-sm text-blue-700 dark:text-blue-400 mt-1">Laporan sudah diserahkan dan sedang menunggu pemeriksaan dari Kepala Bidang.</p>
                </div>
              </div>
            )} */}

            {/* 3. Isi Laporan */}
            <div className="space-y-2">
              <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Isi Laporan</h3>
              <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap bg-muted/30 p-4 rounded-xl border">{report.description}</p>
            </div>
          </div>

          {/* 4. Pemeriksaan Kabid — hanya saat menunggu verifikasi */}
          {report.status === 'awaiting_verification' && effectiveCanVerify && (
            <VerificationSection report={report} token={activeToken} viewerEmail={viewerEmail} />
          )}

          {/* 5 & 6. Foto Laporan Warga + Foto Bukti Penanganan */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-stretch">
            <ReportPhotos photos={report.photos} kind="warga" title="Foto Laporan Warga" />
            {showPicPhotos && <ReportPhotos photos={report.photos} kind="evidence" title="Foto Bukti Penanganan" />}
          </div>
        </div>

        {/* Kolom kanan — Linimasa + Catatan internal + Peta */}
        <div className="space-y-6">
          {hasTimeline && <ReportTimeline timeline={report.timeline} />}
          {/* Server menolak catatan pada laporan yang sudah ditutup. */}
          {report.status !== 'resolved' && report.status !== 'rejected' && <InternalNoteForm token={token} reportCode={report.code} />}
        </div>
      </div>

      {/* Modal: Serahkan ke Kabid untuk Verifikasi */}
      <Dialog
        open={submitDialogOpen}
        onOpenChange={(open) => {
          setSubmitDialogOpen(open);
          if (!open) {
            setValidator(null);
            setEvidenceFile(null);
            setEvidenceCaption('');
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Serahkan ke Kabid untuk Verifikasi</DialogTitle>
            <DialogDescription>Unggah foto bukti penanganan, pilih Kabid verifikator, dan tuliskan catatan.</DialogDescription>
          </DialogHeader>
          <form onSubmit={handleSubmitToValidator} className="space-y-4">
            {requiresEvidence && (
              <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 p-3 rounded-xl border border-amber-200">
                <AlertCircle className="size-4 shrink-0" aria-hidden="true" />
                <span>
                  Kategori laporan ini bersifat fisik dan <strong>wajib</strong> menyertakan foto bukti.
                </span>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="modal-photo">
                Foto Bukti Penanganan {!requiresEvidence && <span className="font-normal text-muted-foreground">(Opsional)</span>}
              </Label>
              <Input id="modal-photo" type="file" accept="image/*" disabled={preparingPhoto} onChange={(e) => void handlePickPhoto(e.target.files?.[0] ?? null)} className="rounded-xl cursor-pointer" />
              {preparingPhoto && <p className="text-xs text-muted-foreground">Menyiapkan foto…</p>}
              {evidenceFile && !preparingPhoto && (
                <p className="text-xs text-muted-foreground">
                  Siap diunggah: {evidenceFile.name} ({mb(evidenceFile.size)})
                </p>
              )}
            </div>
            {uploadedEvidence?.url && (
              <div className="space-y-2 rounded-xl border border-emerald-300 bg-emerald-50 p-3 dark:border-emerald-900 dark:bg-emerald-950/40">
                <p className="flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-300">
                  <CheckCircle2 className="size-4 shrink-0" aria-hidden="true" />
                  Foto bukti berhasil diunggah
                </p>
                <a href={uploadedEvidence.url} target="_blank" rel="noopener noreferrer" className="block">
                  <img src={uploadedEvidence.url} alt="Foto bukti penanganan yang baru diunggah" className="h-32 w-full rounded-lg border bg-background object-cover" />
                </a>
                <a href={uploadedEvidence.url} target="_blank" rel="noopener noreferrer" className="block truncate font-mono text-[11px] text-emerald-800 underline underline-offset-2 dark:text-emerald-300" title={uploadedEvidence.url}>
                  {uploadedEvidence.url}
                </a>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="modal-caption">Keterangan Foto (Opsional)</Label>
              {/* ⚠️ Batasnya SAMA dengan server (500). Membiarkan petugas
                  mengetik lebih panjang lalu menolaknya saat kirim berarti
                  membuang pekerjaan yang sudah dilakukannya. */}
              <Input id="modal-caption" maxLength={500} placeholder="Contoh: Perbaikan jalan berlubang selesai..." value={evidenceCaption} onChange={(e) => setEvidenceCaption(e.target.value)} className="rounded-xl" />
            </div>
            <div className="space-y-2">
              <Label>Verifikator</Label>
              <ValidatorSearch
                key={submitDialogOpen ? `open-${report.code}` : 'closed'}
                value={validator}
                token={token}
                reportCode={report.code}
                excludeEmail={viewerEmail}
                excludeName={viewerName}
                onChange={setValidator}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="modal-note">Catatan Penanganan / Tanggapan</Label>
              <Textarea id="modal-note" placeholder="Tuliskan laporan hasil tindak lanjut lapangan..." value={submitNote} onChange={(e) => setSubmitNote(e.target.value)} className="rounded-xl min-h-[100px]" />
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" disabled={loading} onClick={() => setSubmitDialogOpen(false)} className="rounded-xl">
                Batal
              </Button>
              <Button type="submit" disabled={loading || preparingPhoto} className="rounded-xl">
                {loading ? 'Mengirim...' : 'Serahkan ke Kabid'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}

type VerificationSectionProps = {
  report: ReportDetail;
  token: string;
  viewerEmail: string | null;
};

function VerificationSection({ report, token, viewerEmail }: VerificationSectionProps) {
  const router = useRouter();
  const { update } = useSession();
  const [busy, setBusy] = useState<'approve' | 'reject' | null>(null);
  const [approveOpen, setApproveOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [approveNote, setApproveNote] = useState('');
  const [rejectReason, setRejectReason] = useState('');

  const refreshToken = async (): Promise<string | null> => {
    const newSession = await update({ refreshAccessToken: true });
    if (newSession?.error === 'RefreshAccessTokenError') return null;
    return newSession?.accessToken ?? null;
  };

  // Satu orang tidak boleh menutup laporannya sendiri — tombolnya
  // disembunyikan, bukan ditampilkan lalu ditolak server.
  const isOwnWork = Boolean(report.responded_by) && Boolean(viewerEmail) && (report.responded_by ?? '').toLowerCase() === (viewerEmail ?? '').toLowerCase();

  // Catatan tanggapan petugas diambil dari entri linimasa terakhir saat
  // laporan diserahkan untuk verifikasi.
  const submission = [...(report.timeline ?? [])].reverse().find((entry) => entry.status === 'awaiting_verification');

  const handleApprove = async () => {
    try {
      setBusy('approve');
      await withTokenRefresh(token, refreshToken, (t) =>
        approveReport(t, report.code, approveNote.trim() || undefined),
      );
      toast.success('Laporan disetujui dan dinyatakan selesai');
      setApproveNote('');
      setApproveOpen(false);
      // Laporan sudah keluar dari antrean — kembali ke daftar verifikasi.
      router.push('/verification');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal menyetujui laporan');
    } finally {
      setBusy(null);
    }
  };

  const handleReject = async () => {
    if (!rejectReason.trim()) return;
    try {
      setBusy('reject');
      await withTokenRefresh(token, refreshToken, (t) =>
        rejectReport(t, report.code, rejectReason.trim()),
      );
      toast.success('Laporan dikembalikan ke petugas');
      setRejectReason('');
      setRejectOpen(false);
      // Laporan sudah keluar dari antrean — kembali ke daftar verifikasi.
      router.push('/verification');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Gagal mengembalikan laporan');
    } finally {
      setBusy(null);
    }
  };

  return (
    <section aria-label="Pemeriksaan Kabid" className="rounded-2xl border border-primary/30 bg-card p-6 shadow-xs space-y-4">
      <div className="flex items-center gap-2">
        <ShieldCheck className="size-5 text-primary" aria-hidden="true" />
        <h3 className="text-base font-semibold">Pemeriksaan Kabid</h3>
      </div>
      <p className="-mt-2 text-xs text-muted-foreground">Periksa hasil lapangan dan foto bukti di bawah sebelum memutuskan.</p>

      {submission?.body && (
        <div className="rounded-xl border bg-muted/40 p-4">
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Catatan Petugas Penanganan</p>
          <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed">{submission.body}</p>
          {submission.by && <p className="mt-2 text-xs text-muted-foreground">— {submission.by}</p>}
        </div>
      )}

      {isOwnWork ? (
        <div className="flex items-start gap-2 text-xs text-amber-600 bg-amber-50 dark:bg-amber-950/40 p-3 rounded-xl border border-amber-200 dark:border-amber-900">
          <AlertCircle className="size-4 shrink-0 mt-0.5" aria-hidden="true" />
          <span>Laporan ini Anda tangani sendiri — Anda tidak dapat memverifikasinya. Minta Kabid lain yang memeriksa.</span>
        </div>
      ) : (
        <div className="flex flex-col sm:flex-row gap-3">
          {/* Kembalikan dulu (sekunder), Setujui sebagai keputusan akhir */}
          <AlertDialog open={rejectOpen} onOpenChange={setRejectOpen}>
            <Button asChild variant="outline" disabled={busy !== null} className="sm:order-2 h-11 rounded-xl flex-1 border-destructive/40 text-destructive hover:bg-destructive/10 hover:text-destructive">
              <AlertDialogTrigger>
                <Undo2 className="size-4 mr-2" aria-hidden="true" />
                Kembalikan ke Petugas
              </AlertDialogTrigger>
            </Button>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Kembalikan laporan ini?</AlertDialogTitle>
                <AlertDialogDescription>Laporan kembali ke petugas dengan status belum dapat diproses beserta alasan Anda. Alasan wajib diisi.</AlertDialogDescription>
              </AlertDialogHeader>
              <Textarea aria-label="Alasan pengembalian" placeholder="Tuliskan alasan pengembalian..." value={rejectReason} onChange={(e) => setRejectReason(e.target.value)} className="min-h-[100px]" />
              <AlertDialogFooter>
                <AlertDialogCancel disabled={busy !== null} className="h-11">
                  Batal
                </AlertDialogCancel>
                <Button onClick={handleReject} disabled={busy !== null || !rejectReason.trim()} variant="destructive" className="h-11">
                  {busy === 'reject' ? 'Mengembalikan...' : 'Kembalikan'}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <AlertDialog open={approveOpen} onOpenChange={setApproveOpen}>
            <Button asChild disabled={busy !== null} className="sm:order-1 h-11 rounded-xl flex-1">
              <AlertDialogTrigger>
                <CheckCircle2 className="size-4 mr-2" aria-hidden="true" />
                Setujui &amp; Selesaikan
              </AlertDialogTrigger>
            </Button>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Setujui laporan ini?</AlertDialogTitle>
                <AlertDialogDescription>Laporan akan dinyatakan selesai dan hasilnya dapat dilihat oleh warga pelapor.</AlertDialogDescription>
              </AlertDialogHeader>
              <Textarea aria-label="Catatan verifikasi (opsional)" placeholder="Catatan verifikasi (opsional)" value={approveNote} onChange={(e) => setApproveNote(e.target.value)} />
              <AlertDialogFooter>
                <AlertDialogCancel disabled={busy !== null} className="h-11">
                  Batal
                </AlertDialogCancel>
                <Button onClick={handleApprove} disabled={busy !== null} className="h-11">
                  {busy === 'approve' ? 'Menyetujui...' : 'Setujui'}
                </Button>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      )}
    </section>
  );
}
