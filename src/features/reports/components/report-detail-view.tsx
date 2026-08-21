"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ReportDetail, STATUS_LABEL } from "../types";
import { startReport, uploadEvidence, submitReport } from "../api";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { toast } from "sonner";
import { Play, Upload, Send, MapPin, User, Calendar, AlertCircle } from "lucide-react";
import { ReportPhotos } from "./report-photos";
import { ReportTimeline } from "./report-timeline";
import { ReportMap } from "./report-map";

type ReportDetailViewProps = {
  report: ReportDetail;
  token: string;
};

export function ReportDetailView({ report, token }: ReportDetailViewProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  // Form states
  const [evidenceFile, setEvidenceFile] = useState<File | null>(null);
  const [evidenceCaption, setEvidenceCaption] = useState("");
  const [submitNote, setSubmitNote] = useState("");
  const [kabidEmail, setKabidEmail] = useState("");

  const statusLabel = STATUS_LABEL[report.status] ?? report.status;
  const requiresEvidence = report.category?.requires_evidence ?? false;

  const handleStart = async () => {
    try {
      setLoading(true);
      await startReport(token, report.code);
      toast.success("Penanganan laporan dimulai");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal memulai penanganan");
    } finally {
      setLoading(false);
    }
  };

  const handleUploadEvidence = async (e: React.FormEvent) => {
    e.preventDefault();
    if (requiresEvidence && !evidenceFile) {
      toast.error("Kategori ini wajib menyertakan foto bukti penanganan.");
      return;
    }

    try {
      setLoading(true);
      if (evidenceFile) {
        await uploadEvidence(token, report.code, evidenceFile, evidenceCaption);
        toast.success("Foto bukti berhasil diunggah");
        setEvidenceFile(null);
        setEvidenceCaption("");
      } else {
        toast.info("Tidak ada file yang dipilih untuk diunggah");
      }
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal mengunggah foto bukti");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitToKabid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!submitNote.trim() || !kabidEmail.trim()) {
      toast.error("Catatan tanggapan dan email Kabid wajib diisi.");
      return;
    }

    try {
      setLoading(true);
      await submitReport(token, report.code, {
        note: submitNote,
        kabid_email: kabidEmail,
      });
      toast.success("Laporan berhasil diserahkan ke Kabid");
      setSubmitNote("");
      setKabidEmail("");
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Gagal menyerahkan laporan ke Kabid");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6 max-w-5xl mx-auto pb-12">
      {/* Kartu Informasi Utama */}
      <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b pb-4">
          <div className="space-y-1">
            <div className="flex items-center gap-3">
              <span className="font-mono text-sm font-semibold text-primary">{report.code}</span>
              <Badge variant="secondary" className="font-medium">
                {statusLabel}
              </Badge>
              {report.category?.name && (
                <span className="text-xs font-medium px-2.5 py-0.5 rounded-md bg-secondary/10 text-secondary-foreground">
                  {report.category.name}
                </span>
              )}
            </div>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground">
              {report.title}
            </h1>
          </div>

          {/* Tombol Aksi Cepat (Mulai Tangani) */}
          {report.status === "submitted" || report.status === "dispatched" ? (
            <Button onClick={handleStart} disabled={loading} className="gap-2 rounded-xl h-11 px-6 shadow-sm">
              <Play className="size-4 fill-current" />
              Mulai Tangani
            </Button>
          ) : null}
        </div>

        {/* Grid Meta Info */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
          <div className="flex items-start gap-3 rounded-xl bg-muted/40 p-4 border">
            <User className="size-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-muted-foreground font-medium">Pelapor</p>
              <p className="font-semibold text-foreground mt-0.5">{report.reporter_name ?? "Warga Anonim"}</p>
              {report.reporter_phone && (
                <p className="text-xs text-muted-foreground">{report.reporter_phone}</p>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-muted/40 p-4 border">
            <MapPin className="size-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-muted-foreground font-medium">Lokasi Kejadian</p>
              <p className="font-semibold text-foreground mt-0.5">
                {report.location?.address ?? "Kabupaten Ponorogo"}
              </p>
            </div>
          </div>

          <div className="flex items-start gap-3 rounded-xl bg-muted/40 p-4 border">
            <Calendar className="size-5 text-primary shrink-0 mt-0.5" />
            <div>
              <p className="text-xs text-muted-foreground font-medium">Batas Waktu (SLA)</p>
              <p className="font-semibold text-foreground mt-0.5">
                {report.sla?.due_at ? new Date(report.sla.due_at).toLocaleDateString("id-ID", { dateStyle: "long" }) : "Tidak ada batas"}
              </p>
            </div>
          </div>
        </div>

        {/* Isi Laporan */}
        <div className="space-y-2">
          <h3 className="text-sm font-semibold text-muted-foreground uppercase tracking-wider">Isi Laporan</h3>
          <p className="text-sm leading-relaxed text-foreground whitespace-pre-wrap bg-muted/30 p-4 rounded-xl border">
            {report.description}
          </p>
        </div>
      </div>

      {/* Foto Laporan Warga */}
      <ReportPhotos photos={report.photos} />

      {/* Peta Lokasi Kejadian */}
      {report.location && (
        <ReportMap
          latitude={report.location.latitude}
          longitude={report.location.longitude}
          address={report.location.address}
        />
      )}

      {/* Formulir Tindak Lanjut (Hanya tampil saat status in_progress) */}
      {report.status === "in_progress" && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Unggah Bukti */}
          <form onSubmit={handleUploadEvidence} className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
            <h3 className="text-base font-semibold flex items-center gap-2">
              <Upload className="size-5 text-primary" />
              Unggah Foto Bukti Penanganan
            </h3>
            {requiresEvidence && (
              <div className="flex items-center gap-2 text-xs text-amber-600 bg-amber-50 p-3 rounded-xl border border-amber-200">
                <AlertCircle className="size-4 shrink-0" />
                <span>Kategori laporan ini bersifat fisik dan <strong>wajib</strong> menyertakan foto bukti.</span>
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="photo">Berkas Foto</Label>
              <Input
                id="photo"
                type="file"
                accept="image/*"
                onChange={(e) => setEvidenceFile(e.target.files?.[0] ?? null)}
                className="rounded-xl cursor-pointer"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="caption">Keterangan Foto (Opsional)</Label>
              <Input
                id="caption"
                placeholder="Contoh: Perbaikan jalan berlubang selesai..."
                value={evidenceCaption}
                onChange={(e) => setEvidenceCaption(e.target.value)}
                className="rounded-xl"
              />
            </div>
            <Button type="submit" disabled={loading} variant="secondary" className="w-full rounded-xl h-10">
              Unggah Foto Bukti
            </Button>
          </form>

          {/* Serahkan ke Kabid */}
          <form onSubmit={handleSubmitToKabid} className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
            <h3 className="text-base font-semibold flex items-center gap-2">
              <Send className="size-5 text-primary" />
              Serahkan ke Kepala Bidang (Kabid)
            </h3>
            <div className="space-y-2">
              <Label htmlFor="kabid_email">Email Kepala Bidang</Label>
              <Input
                id="kabid_email"
                type="email"
                placeholder="kabid@ponorogo.go.id"
                value={kabidEmail}
                onChange={(e) => setKabidEmail(e.target.value)}
                required
                className="rounded-xl"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="note">Catatan Penanganan / Tanggapan</Label>
              <Textarea
                id="note"
                placeholder="Tuliskan laporan hasil tindak lanjut lapangan..."
                value={submitNote}
                onChange={(e) => setSubmitNote(e.target.value)}
                required
                className="rounded-xl min-h-[100px]"
              />
            </div>
            <Button type="submit" disabled={loading} className="w-full rounded-xl h-10">
              Serahkan ke Kabid untuk Verifikasi
            </Button>
          </form>
        </div>
      )}

      {/* Linimasa */}
      <ReportTimeline timeline={report.timeline} />
    </div>
  );
}
