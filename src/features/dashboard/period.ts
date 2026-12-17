// Nilai periode berbentuk "YYYY-MM" atau "all" untuk semua waktu.
export const MONTH_NAMES = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
] as const;

const PERIOD_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;

export function formatPeriod(year: number, month1to12: number): string {
  return `${year}-${String(month1to12).padStart(2, "0")}`;
}

export function currentPeriod(): string {
  const now = new Date();
  return formatPeriod(now.getFullYear(), now.getMonth() + 1);
}

// Bawaan dashboard adalah semua periode. Nilai tak dikenal dari URL ikut
// jatuh ke sini, bukan membuat halaman jatuh.
export function parsePeriod(value: string | undefined): string {
  if (value === "all") return "all";
  if (value && PERIOD_PATTERN.test(value)) return value;
  return "all";
}

export function periodLabel(period: string): string {
  if (period === "all") return "Semua Periode";
  const [year, month] = period.split("-");
  return `${MONTH_NAMES[Number(month) - 1]} ${year}`;
}

export function previousPeriod(period: string): string | null {
  if (period === "all") return null;
  const [year, month] = period.split("-").map(Number);
  return month === 1
    ? formatPeriod(year - 1, 12)
    : formatPeriod(year, month - 1);
}

export function isInPeriod(dateStr: string | null | undefined, period: string): boolean {
  if (period === "all") return true;
  if (!dateStr) return false;
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return false;
  return (
    formatPeriod(date.getFullYear(), date.getMonth() + 1) === period
  );
}

export type PeriodOption = { value: string; label: string };

// Pilihan turun dari bulan berjalan, 13 bulan ke belakang.
export function periodOptions(): PeriodOption[] {
  const options: PeriodOption[] = [{ value: "all", label: "Semua Periode" }];
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth() + 1;
  for (let i = 0; i < 13; i++) {
    options.push({
      value: formatPeriod(year, month),
      label: `${MONTH_NAMES[month - 1]} ${year}`,
    });
    month -= 1;
    if (month === 0) {
      month = 12;
      year -= 1;
    }
  }
  return options;
}
