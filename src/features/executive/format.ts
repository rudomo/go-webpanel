// Null berarti belum ada data — ditampilkan "-", bukan 0 (§3 dokumen API).
export function formatDecimal(value: number | null | undefined): string {
  return value == null
    ? "-"
    : value.toLocaleString("id-ID", { minimumFractionDigits: 1, maximumFractionDigits: 1 });
}

export function formatPercent(value: number | null | undefined): string {
  return value == null ? "-" : `${value}%`;
}
