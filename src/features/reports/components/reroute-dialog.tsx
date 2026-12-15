'use client';

import { cn } from '@/lib/utils';
import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import { ArrowRightLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { fetchOpds, rerouteReport, type OpdOption } from '../api';
import { withTokenRefresh } from '@/lib/client-session';

type RerouteDialogProps = {
  token: string;
  reportCode: string;
  currentOpdName?: string | null;
  /**
   * Dipanggil setelah laporan berhasil dialihkan, sebelum kembali ke daftar.
   * Panel samping Laporan Warga memakainya untuk menutup dirinya: laporan itu
   * kini milik OPD lain dan detailnya tidak dapat dimuat lagi.
   */
  onRerouted?: () => void;
  /** Kelas tambahan untuk tombol pemicunya, mis. `w-full` di panel samping. */
  className?: string;
};

/**
 * Alihkan laporan salah tujuan ke OPD lain.
 *
 * Yang boleh: admin OPD dan Kabid. Panel tidak dapat mengetahui izin itu dari
 * token (token hanya membawa peran), jadi tombolnya tetap tampil dan penolakan
 * server ditampilkan apa adanya — pola yang sama dengan "Kelola Pemeriksa".
 *
 * Setelah dialihkan, laporan tidak lagi terlihat oleh OPD ini, jadi petugas
 * dikembalikan ke daftar laporan.
 */
export function RerouteDialog({ token, reportCode, currentOpdName, onRerouted, className }: RerouteDialogProps) {
  const router = useRouter();
  const { data: session, update } = useSession();
  const [open, setOpen] = useState(false);
  const [opds, setOpds] = useState<OpdOption[] | null>(null);
  const [opdId, setOpdId] = useState<string>('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);

  const refreshToken = async (): Promise<string | null> => {
    const newSession = await update({ refreshAccessToken: true });
    if (newSession?.error === 'RefreshAccessTokenError') return null;
    return newSession?.accessToken ?? null;
  };

  useEffect(() => {
    if (!open || opds !== null) return;
    const activeToken = session?.accessToken ?? token;
    withTokenRefresh(activeToken, refreshToken, (t) => fetchOpds(t))
      .then(setOpds)
      .catch((error) => {
        setOpds([]);
        toast.error(error instanceof Error ? error.message : 'Daftar OPD gagal dimuat.');
      });
  }, [open, opds, token, session?.accessToken]);

  const choices = (opds ?? []).filter((o) => o.name !== currentOpdName);
  const target = choices.find((o) => String(o.id) === opdId);

  const handleSubmit = async () => {
    if (!target || !reason.trim()) {
      toast.error('Pilih OPD tujuan dan tuliskan alasannya.');
      return;
    }

    try {
      setSaving(true);
      const activeToken = session?.accessToken ?? token;
      await withTokenRefresh(activeToken, refreshToken, (t) => rerouteReport(t, reportCode, target.id, reason));
      toast.success(`Laporan dialihkan ke ${target.name}. Warga sudah diberi tahu.`);
      setOpen(false);
      onRerouted?.();
      router.push('/reports');
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Laporan gagal dialihkan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        onClick={() => setOpen(true)}
        className={cn('gap-2 rounded-xl h-11 px-6 cursor-pointer', className)}
      >
        <ArrowRightLeft className="size-4" aria-hidden="true" />
        Alihkan ke OPD Lain
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Alihkan ke OPD Lain</DialogTitle>
            <DialogDescription>
              Untuk laporan yang bukan kewenangan OPD ini. Tenggat (SLA) tidak dimulai ulang, dan
              warga diberi tahu bahwa laporannya diteruskan.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="reroute-opd">OPD tujuan</Label>
              <Select value={opdId} onValueChange={setOpdId} disabled={opds === null}>
                <SelectTrigger id="reroute-opd" className="w-full">
                  <SelectValue placeholder={opds === null ? 'Memuat daftar OPD…' : 'Pilih OPD tujuan'} />
                </SelectTrigger>
                <SelectContent>
                  {choices.map((o) => (
                    <SelectItem key={o.id} value={String(o.id)}>
                      {o.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reroute-reason">Alasan pengalihan</Label>
              <Textarea
                id="reroute-reason"
                value={reason}
                maxLength={1000}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Mis. jalan ini kewenangan provinsi, bukan kabupaten."
                className="rounded-xl min-h-[80px]"
              />
              <p className="text-xs text-muted-foreground">
                Disimpan sebagai catatan internal untuk OPD tujuan — tidak terlihat oleh warga.
              </p>
            </div>
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setOpen(false)} className="cursor-pointer">
              Batal
            </Button>
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={saving || !target || !reason.trim()}
              className="cursor-pointer"
            >
              {saving ? 'Mengalihkan…' : 'Alihkan'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
