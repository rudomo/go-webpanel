import { ReportTimelineEntry, STATUS_LABEL } from '../types';
import { History, CheckCircle2, Lock } from 'lucide-react';
import { formatDateTime } from '@/lib/format';

type ReportTimelineProps = {
  timeline: ReportTimelineEntry[];
  opdName?: string | null;
};

/**
 * Isi tanggapan lama yang berupa NAMA STATUS mentah.
 *
 * Sampai 15 Nov 2026 panel mengirim `"in_progress"` dan
 * `"awaiting_verification"` sebagai isi tanggapan, alih-alih kalimat petugas.
 * Baris lama itu masih ada di basis data; di sini diganti kalimat yang
 * terbaca, sementara tanggapan baru tampil apa adanya.
 */
const LEGACY_BODY: Record<string, string> = {
  in_progress: 'Laporan mulai ditangani.',
  awaiting_verification: 'Hasil penanganan diserahkan untuk diperiksa.',
};

export function ReportTimeline({ timeline, opdName }: ReportTimelineProps) {
  if (!timeline || timeline.length === 0) return null;

  return (
    <div className="rounded-2xl border bg-card p-6 shadow-xs space-y-4">
      <h3 className="text-base font-semibold flex items-center gap-2">
        <History className="size-5 text-primary" aria-hidden="true" />
        Linimasa Penanganan
      </h3>
      <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-border">
        {timeline.map((item, i) => {
          const internal = item.internal === true;
          const title = internal
            ? 'Catatan internal'
            : (STATUS_LABEL[item.status] ?? item.status);
          const body = item.body ? (LEGACY_BODY[item.body.trim()] ?? item.body) : null;

          return (
            <div key={i} className="relative space-y-1">
              <span
                className={
                  internal
                    ? 'absolute -left-6 flex size-5 items-center justify-center rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300'
                    : 'absolute -left-6 flex size-5 items-center justify-center rounded-full bg-primary/20 text-primary'
                }
              >
                {internal ? (
                  <Lock className="size-3" aria-hidden="true" />
                ) : (
                  <CheckCircle2 className="size-3.5" aria-hidden="true" />
                )}
              </span>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <h4 className="text-sm font-semibold text-foreground">{title}</h4>
                <span className="text-xs text-muted-foreground">
                  {item.at ? formatDateTime(item.at) : ''}
                </span>
              </div>
              {body && (
                <p
                  className={
                    internal
                      ? 'whitespace-pre-line text-sm text-amber-900 bg-amber-50 p-3 rounded-xl border border-amber-200 dark:text-amber-100 dark:bg-amber-900/20 dark:border-amber-800'
                      : 'whitespace-pre-line text-sm text-muted-foreground bg-muted/50 p-3 rounded-xl border'
                  }
                >
                  {body}
                </p>
              )}
              {internal && (
                <p className="text-xs text-amber-700 dark:text-amber-300">Hanya terlihat petugas — tidak dikirim ke warga.</p>
              )}
              {item.by && (
                <p className="text-xs text-muted-foreground">
                  Oleh: <span className="font-medium text-foreground">{item.status === 'in_progress' && !internal && opdName ? `Tim ${opdName}` : item.by}</span>
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
