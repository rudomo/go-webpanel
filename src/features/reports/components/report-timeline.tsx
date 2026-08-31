import { ReportTimelineEntry, STATUS_LABEL } from '../types';
import { History, CheckCircle2 } from 'lucide-react';

type ReportTimelineProps = {
  timeline: ReportTimelineEntry[];
  opdName?: string | null;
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
          const statusLabel = STATUS_LABEL[item.status] ?? item.status;
          return (
            <div key={i} className="relative space-y-1">
              <span className="absolute -left-6  flex size-5 items-center justify-center rounded-full bg-primary/20 text-primary">
                <CheckCircle2 className="size-3.5" aria-hidden="true" />
              </span>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1">
                <h4 className="text-sm font-semibold text-foreground">{statusLabel}</h4>
                <span className="text-xs text-muted-foreground">
                  {item.at
                    ? new Date(item.at).toLocaleString('id-ID', {
                        dateStyle: 'medium',
                        timeStyle: 'short',
                      })
                    : ''}
                </span>
              </div>
              {item.status === 'in_progress' ? (
                <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-xl border">Laporan Dalam Penanganan</p>
              ) : item.status === 'awaiting_verification' ? (
                <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-xl border">Laporan Selesai Menunggu Verifikasi</p>
              ) : item.body ? (
                <p className="text-sm text-muted-foreground bg-muted/50 p-3 rounded-xl border"></p>
              ) : null}
              {item.by && (
                <p className="text-xs text-muted-foreground">
                  Oleh: <span className="font-medium text-foreground">{item.status === 'in_progress' && opdName ? `Tim ${opdName}` : item.by}</span>
                </p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
