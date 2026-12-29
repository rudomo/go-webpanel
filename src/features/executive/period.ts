export const MONTH_NAMES = [
  "Januari", "Februari", "Maret", "April", "Mei", "Juni",
  "Juli", "Agustus", "September", "Oktober", "November", "Desember",
];

// Lapor GO baru beroperasi Agustus 2026; bulan sebelumnya pasti kosong.
const FIRST_MONTH = "2026-08";

// "YYYY-MM-DD" menurut WIB, bukan zona waktu server.
export function todayWib(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

export function monthLabel(month: string): string {
  return `${MONTH_NAMES[Number(month.slice(5, 7)) - 1]} ${month.slice(0, 4)}`;
}

// Terbaru di atas.
export function availableMonths(today = todayWib()): string[] {
  const months: string[] = [];
  let year = Number(today.slice(0, 4));
  let month = Number(today.slice(5, 7));
  for (;;) {
    const value = `${year}-${String(month).padStart(2, "0")}`;
    if (value < FIRST_MONTH) return months;
    months.push(value);
    month -= 1;
    if (month === 0) {
      month = 12;
      year -= 1;
    }
  }
}

export function availableYears(today = todayWib()): string[] {
  const first = Number(FIRST_MONTH.slice(0, 4));
  return Array.from({ length: Number(today.slice(0, 4)) - first + 1 }, (_, i) => String(Number(today.slice(0, 4)) - i));
}
