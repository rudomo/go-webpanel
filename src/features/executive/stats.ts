import type { PeriodStats } from "./types";

// Server tidak mengirim jumlah belum selesai per periode/PD, jadi diturunkan
// dari rasio selesai: persentase laporan masuk (di luar yang ditolak) yang kini
// sudah selesai. Rasionya bilangan bulat, jadi hasilnya pasti tepat selama
// laporan yang dihitung di bawah 100.
export function unresolvedCount({ received, rejected, resolution_rate }: PeriodStats): number {
  const eligible = received - rejected;
  return eligible - Math.round((eligible * (resolution_rate ?? 0)) / 100);
}

// `period` = "bulan lalu" / "tahun lalu". Angka pembanding yang nol atau belum
// ada tidak bisa dipersentasekan, jadi ditulis apa adanya sebagai 0.
export function change(current: number, previous: number | undefined, period: string): string {
  if (!previous) return `${period}: 0`;
  const percent = Math.round(((current - previous) / previous) * 100);
  if (percent === 0) return `sama dengan ${period}`;
  return `${percent > 0 ? "▲" : "▼"} ${Math.abs(percent)}% dari ${period}`;
}

export function previousValue(value: number | null | undefined, period: string, format: (value: number) => string) {
  return `${period}: ${format(value ?? 0)}`;
}
