import { tableFeatures } from "@tanstack/react-table"

// Tabel laporan dipaginasi di server (URL ?page=, lihat ReportPagination).
// Sorting/filtering/pagination/selection client tidak dinyalakan — fitur yang
// tidak didaftarkan ikut disikat dari bundel.
export const features = tableFeatures({})

// Generik pertama untuk ColumnDef/Column/Table/Row agar masing-masing tahu
// API fitur mana yang tersedia.
export type ReportTableFeatures = typeof features