'use client';

import { createColumnHelper } from '@tanstack/react-table';
import { AlertCircle, Calendar, CheckCircle2, ClipboardCheck, Map, MapPin, Send, Wrench, XCircle } from 'lucide-react';
import { ReportListItem, STATUS_LABEL } from '../types';
import { formatDate } from '@/lib/format';
import { type ReportTableFeatures } from './report-table-features';

const columnHelper = createColumnHelper<ReportTableFeatures, ReportListItem>();

/* ------------------------------------------------------------------ */
/* SLA — tenggat relevan beda per tahap laporan; ditetapkan server.    */
/* ------------------------------------------------------------------ */

type SlaStage = {
  label: string;
  due: string | null;
  overdue: boolean;
};

export function slaStage(report: ReportListItem): SlaStage {
  const sla = report.sla;
  switch (report.status) {
    case 'dispatched':
      return {
        label: 'Batas respons',
        due: sla?.response_due_at ?? null,
        overdue: Boolean(sla?.response_overdue),
      };
    case 'in_progress':
      return {
        label: 'Batas selesai',
        due: sla?.due_at ?? null,
        overdue: Boolean(sla?.resolution_overdue),
      };
    case 'awaiting_verification':
      return {
        label: 'Batas verifikasi',
        due: sla?.verification_due_at ?? null,
        overdue: Boolean(sla?.verification_overdue),
      };
    default:
      return { label: 'Diverifikasi', due: report.verified_at ?? null, overdue: false };
  }
}

function googleMapsUrl(location: ReportListItem['location'] | null | undefined) {
  const lat = location?.latitude;
  const lng = location?.longitude;
  if (typeof lat === 'number' && Number.isFinite(lat) && typeof lng === 'number' && Number.isFinite(lng)) {
    return `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`;
  }

  const address = location?.address?.trim();
  if (address) {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`;
  }

  return null;
}

export /* ------------------------------------------------------------------ */
/* Status pill — ikon + label teks + warna token tema.                 */
/* Warna HANYA pelengkap: yang dibaca petugas adalah ikon dan kata.    */
/* ------------------------------------------------------------------ */

const STATUS_STYLE: Record<string, { Icon: React.ComponentType<{ className?: string }>; className: string }> = {
  dispatched: {
    Icon: Send,
    // Diteruskan ke OPD — menunggu respons, warna amber (chart-3).
    className: 'bg-chart-3/10 text-chart-3 ring-chart-3/30',
  },
  in_progress: {
    Icon: Wrench,
    // Sedang ditangani — aktif, warna teal utama (primary).
    className: 'bg-primary/10 text-primary ring-primary/30',
  },
  awaiting_verification: {
    Icon: ClipboardCheck,
    // Menunggu pemeriksaan — netral-info, warna cornflower (chart-2).
    className: 'bg-chart-2/10 text-chart-2 ring-chart-2/30',
  },
  resolved: {
    Icon: CheckCircle2,
    // Selesai — sukses, warna sage (chart-1).
    className: 'bg-chart-1/10 text-chart-1 ring-chart-1/30',
  },
  rejected: {
    Icon: XCircle,
    className: 'bg-destructive/10 text-destructive ring-destructive/30',
  },
};

// Status dari server di masa depan belum tentu dikenali — tampilkan label
// apa adanya dengan warna netral, jangan jatuhkan halaman.
export function StatusPill({ status }: { status: string }) {
  const style = STATUS_STYLE[status] ?? {
    Icon: AlertCircle,
    className: 'bg-muted text-muted-foreground ring-border',
  };
  const label = STATUS_LABEL[status] ?? status;
  const { Icon } = style;

  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold ring-1 ring-inset ${style.className}`}>
      <Icon className="size-3.5 shrink-0" aria-hidden="true" />
      {label}
    </span>
  );
}

/* ------------------------------------------------------------------ */
/* Definisi kolom                                                       */
/* ------------------------------------------------------------------ */

export const columns = columnHelper.columns([
  columnHelper.display({
    id: 'number',
    header: () => <span className="font-semibold text-[11px] uppercase tracking-wider">No.</span>,
    cell: ({ row }) => <div className="text-center text-sm text-muted-foreground">{row.index + 1}</div>,
  }),

  columnHelper.accessor('title', {
    header: () => <span className="font-semibold text-[11px] uppercase tracking-wider">Laporan</span>,
    cell: ({ row }) => {
      const report = row.original;
      const receivedAt = report.sla?.received_at;
      return (
        <div className="space-y-1">
          {/* Detail dibuka lewat panel sebaris saat baris dipilih — bukan
              lagi halaman terpisah /reports/{code}. */}
          <span className="block truncate font-mono text-xs font-bold text-primary">{report.code}</span>
          <span className="line-clamp-1 font-semibold text-foreground">{report.title}</span>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
            {report.category?.name && <span className="inline-flex items-center rounded-md bg-primary/10 px-2 py-0.5 font-medium text-primary">{report.category.name}</span>}
            {receivedAt && (
              <span className="inline-flex items-center gap-1 whitespace-nowrap">
                <Calendar className="size-3 text-muted-foreground/70" aria-hidden="true" />
                {formatDate(receivedAt)}
              </span>
            )}
          </div>
        </div>
      );
    },
  }),

  columnHelper.accessor((report) => report.location?.address ?? 'Wilayah Kabupaten', {
    id: 'location',
    header: () => <span className="font-semibold text-[11px] uppercase tracking-wider">Lokasi</span>,
    cell: ({ row }) => {
      const href = googleMapsUrl(row.original.location);
      const label = `Buka lokasi ${row.original.code} di Google Maps`;

      if (!href) {
        return (
          <div className="flex max-w-[240px] items-center gap-1.5">
            <span className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground/40" aria-hidden="true">
              <MapPin className="size-6" />
            </span>
          </div>
        );
      }

      return (
        <div className="flex max-w-[240px] items-center gap-1.5">
          <a
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={label}
            title="Buka di Google Maps"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground/70 transition-colors hover:bg-muted hover:text-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={(e) => e.stopPropagation()}
          >
            <MapPin className="size-6" aria-hidden="true" />
          </a>
        </div>
      );
    },
  }),

  columnHelper.accessor('status', {
    header: () => <span className="font-semibold text-[11px] uppercase tracking-wider">Status</span>,
    // Pada layar kecil kolom "Batas Waktu" disembunyikan, jadi status
    // menyertakan penanda telat bergaya label — warna bukan satu-satunya.
    cell: ({ getValue, row }) => {
      const overdue = slaStage(row.original).overdue;
      return (
        <div className="flex flex-col items-start gap-1">
          <StatusPill status={getValue()} />
          {overdue && (
            <span className="md:hidden inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide text-destructive">
              <AlertCircle className="size-3" aria-hidden="true" />
              Telat
            </span>
          )}
        </div>
      );
    },
  }),

  columnHelper.display({
    id: 'deadline',
    header: () => <span className="font-semibold text-[11px] uppercase tracking-wider">Batas Waktu</span>,
    cell: ({ row }) => {
      const stage = slaStage(row.original);
      if (!stage.due) {
        return <span className="text-xs text-muted-foreground">—</span>;
      }
      return (
        <div className="flex items-center gap-1.5 text-xs">
          <span className="sr-only">{stage.label}</span>
          <div className="leading-tight">
            {/* Warna bukan satu-satunya penanda — tahap & telat tertulis */}
            <p className="text-muted-foreground">{stage.label}</p>
            <p className={stage.overdue ? 'font-bold text-destructive' : 'font-semibold text-foreground'}>
              {formatDate(stage.due)}
              {stage.overdue && ' · telat'}
            </p>
          </div>
          {stage.overdue && <AlertCircle className="size-4 shrink-0 animate-pulse text-destructive" aria-label="Lewat batas waktu" />}
        </div>
      );
    },
  }),
]);
