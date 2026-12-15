'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useSession } from 'next-auth/react';
import { toast } from 'sonner';
import { Lock } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { addInternalNote } from '../api';
import { withTokenRefresh } from '@/lib/client-session';

const MAX = 2000;

type InternalNoteFormProps = {
  token: string;
  /**
   * Dipanggil setelah catatan tersimpan. Panel samping Laporan Warga memuat
   * detailnya sendiri di klien, jadi `router.refresh()` tidak memperbaruinya —
   * panel itu memuat ulang lewat callback ini.
   */
  onSaved?: () => void;
  reportCode: string;
};

/**
 * Catatan internal antar-petugas dan Kabid.
 *
 * Tidak mengubah status laporan dan tidak pernah sampai ke warga — beda dari
 * tanggapan yang menyertai "Mulai Penanganan" dan "Serahkan ke Kabid", yang
 * tampil di aplikasi warga.
 */
export function InternalNoteForm({ token, reportCode, onSaved }: InternalNoteFormProps) {
  const router = useRouter();
  const { data: session, update } = useSession();
  const [note, setNote] = useState('');
  const [saving, setSaving] = useState(false);

  const refreshToken = async (): Promise<string | null> => {
    const newSession = await update({ refreshAccessToken: true });
    if (newSession?.error === 'RefreshAccessTokenError') return null;
    return newSession?.accessToken ?? null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!note.trim()) {
      toast.error('Catatan masih kosong.');
      return;
    }

    try {
      setSaving(true);
      const activeToken = session?.accessToken ?? token;
      await withTokenRefresh(activeToken, refreshToken, (t) => addInternalNote(t, reportCode, note));
      setNote('');
      toast.success('Catatan internal tersimpan.');
      onSaved?.();
      router.refresh();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Catatan gagal disimpan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="rounded-2xl border bg-card p-6 shadow-xs space-y-3">
      <Label htmlFor="internal-note" className="flex items-center gap-2 text-base font-semibold">
        <Lock className="size-4 text-amber-600 dark:text-amber-400" aria-hidden="true" />
        Catatan Internal
      </Label>
      <p className="text-xs text-muted-foreground">
        Untuk koordinasi antar-petugas dan Kabid. Tidak mengubah status dan tidak terlihat oleh warga.
      </p>
      <Textarea
        id="internal-note"
        value={note}
        maxLength={MAX}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Mis. sudah dikoordinasikan dengan UPT, menunggu jadwal alat berat."
        className="rounded-xl min-h-[80px]"
      />
      <div className="flex items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">{note.length}/{MAX}</span>
        <Button type="submit" disabled={saving || !note.trim()} className="cursor-pointer">
          {saving ? 'Menyimpan…' : 'Simpan Catatan'}
        </Button>
      </div>
    </form>
  );
}
