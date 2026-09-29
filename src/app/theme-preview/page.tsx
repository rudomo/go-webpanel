import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Separator } from "@/components/ui/separator";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CORE_TOKENS,
  CHART_TOKENS,
  SIDEBAR_TOKENS,
  ThemePreviewToggle,
  TokenSection,
  ThemeCompare,
} from "./theme-preview-tools";
import { InteractiveComponents } from "./interactive-components";
import { lexend, sourceSans } from "./fonts";
import "./theme.css";

export const metadata = {
  title: "Pratinjau Tema — Sage Warm",
  description:
    "Halaman demo token desain tema Sage Warm — nyaman di mata, cocok untuk sesi panjang.",
};

/* ------------------------------------------------------------------ */
/* DATA DEMO                                                            */
/* ------------------------------------------------------------------ */

const STATUS_ITEMS = [
  {
    label: "Diteruskan ke OPD",
    icon: "→",
    className:
      "border-red-200 bg-red-50/80 text-red-700 dark:border-red-800/50 dark:bg-red-950/35 dark:text-red-300",
  },
  {
    label: "Sedang Ditangani",
    icon: "◷",
    className:
      "border-amber-200 bg-amber-50/80 text-amber-700 dark:border-amber-700/50 dark:bg-amber-950/35 dark:text-amber-300",
  },
  {
    label: "Menunggu Pemeriksaan",
    icon: "⏳",
    className:
      "border-sky-200 bg-sky-50/80 text-sky-700 dark:border-sky-700/50 dark:bg-sky-950/35 dark:text-sky-300",
  },
  {
    label: "Selesai",
    icon: "✓",
    className:
      "border-teal-200 bg-teal-50/80 text-teal-700 dark:border-teal-700/50 dark:bg-teal-950/35 dark:text-teal-300",
  },
  {
    label: "Belum Dapat Diproses",
    icon: "✕",
    className: "border-border bg-muted text-muted-foreground",
  },
];

const KPI_ITEMS = [
  {
    title: "Total Laporan",
    value: "1.284",
    delta: "+12% minggu ini",
    trend: "up",
    icon: (
      <svg
        viewBox="0 0 20 20"
        fill="currentColor"
        className="size-5"
        aria-hidden="true"
      >
        <path d="M2 10a8 8 0 1116 0A8 8 0 012 10zm8-5a1 1 0 011 1v3.586l2.707 2.707a1 1 0 01-1.414 1.414l-3-3A1 1 0 019 10V6a1 1 0 011-1z" />
      </svg>
    ),
  },
  {
    title: "Sedang Ditangani",
    value: "96",
    delta: "3 melewati SLA",
    trend: "warn",
    icon: (
      <svg
        viewBox="0 0 20 20"
        fill="currentColor"
        className="size-5"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M10 18a8 8 0 100-16 8 8 0 000 16zm.75-11.25a.75.75 0 00-1.5 0v4.59L7.3 13.24a.75.75 0 001.4.52l1.75-4.75a.75.75 0 00.05-.27V6.75z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
  {
    title: "Menunggu Verifikasi",
    value: "17",
    delta: "antrean Kabid",
    trend: "neutral",
    icon: (
      <svg
        viewBox="0 0 20 20"
        fill="currentColor"
        className="size-5"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M16.704 4.153a.75.75 0 01.143 1.052l-8 10.5a.75.75 0 01-1.127.075l-4.5-4.5a.75.75 0 011.06-1.06l3.894 3.893 7.48-9.817a.75.75 0 011.05-.143z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
  {
    title: "Rata-rata SLA",
    value: "2,4 hari",
    delta: "batas 14 hari",
    trend: "good",
    icon: (
      <svg
        viewBox="0 0 20 20"
        fill="currentColor"
        className="size-5"
        aria-hidden="true"
      >
        <path
          fillRule="evenodd"
          d="M10 2a8 8 0 100 16A8 8 0 0010 2zM6.75 9.25a.75.75 0 000 1.5h4.59l-2.1 1.95a.75.75 0 001.02 1.1l3.5-3.25a.75.75 0 000-1.1l-3.5-3.25a.75.75 0 10-1.02 1.1l2.1 1.95H6.75z"
          clipRule="evenodd"
        />
      </svg>
    ),
  },
];

const TABLE_ROWS = [
  {
    code: "LB-2026-09-0127",
    title: "Drainase tersumbat di depan SMPN 1",
    opd: "Dinas PUPR",
    status: "Diteruskan ke OPD",
    tone: "text-red-700 dark:text-red-300 border-red-200 bg-red-50/80 dark:border-red-800/50 dark:bg-red-950/35",
  },
  {
    code: "LB-2026-09-0126",
    title: "Penerangan jalan mati di Jl. Imam Bonjol",
    opd: "Dinas Perhubungan",
    status: "Sedang Ditangani",
    tone: "text-amber-700 dark:text-amber-300 border-amber-200 bg-amber-50/80 dark:border-amber-700/50 dark:bg-amber-950/35",
  },
  {
    code: "LB-2026-09-0125",
    title: "Lampu PJU Jl. Sudirman malam ini mati",
    opd: "Dinas Perhubungan",
    status: "Menunggu Pemeriksaan",
    tone: "text-sky-700 dark:text-sky-300 border-sky-200 bg-sky-50/80 dark:border-sky-700/50 dark:bg-sky-950/35",
  },
  {
    code: "LB-2026-09-0124",
    title: "Perbaikan trotoar alun-alun selesai",
    opd: "Dinas PUPR",
    status: "Selesai",
    tone: "text-teal-700 dark:text-teal-300 border-teal-200 bg-teal-50/80 dark:border-teal-700/50 dark:bg-teal-950/35",
  },
];

/* ------------------------------------------------------------------ */
/* HELPER: KPI card delta color                                         */
/* ------------------------------------------------------------------ */

function deltaClass(trend: string) {
  if (trend === "up") return "text-teal-600 dark:text-teal-400";
  if (trend === "warn") return "text-red-600 dark:text-red-400";
  if (trend === "good") return "text-teal-600 dark:text-teal-400";
  return "text-muted-foreground";
}

/* ------------------------------------------------------------------ */
/* PAGE                                                                 */
/* ------------------------------------------------------------------ */

export default function ThemePreviewPage() {
  return (
    <div className={`theme-preview ${lexend.variable} ${sourceSans.variable}`}>
      <div className="min-h-screen bg-background text-foreground">
        <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
          {/* ——— HEADER ——— */}
          <header className="mb-10 flex flex-wrap items-start justify-between gap-4">
            <div>
              <div className="mb-3 flex flex-wrap items-center gap-2">
                <Badge
                  variant="outline"
                  className="border-primary/30 bg-primary/8 text-primary"
                >
                  TEMA AKTIF — diterapkan ke seluruh aplikasi
                </Badge>
                <Link
                  href="/theme-preview/dashboard"
                  className="inline-flex h-7 items-center gap-1.5 rounded-md border bg-card px-3 text-xs font-medium text-muted-foreground shadow-xs transition-colors hover:bg-accent hover:text-foreground"
                >
                  Lihat Demo Dashboard →
                </Link>
              </div>
              <h1 className="text-3xl font-bold tracking-tight">
                Tema Sage Warm
              </h1>
              <p className="mt-1.5 max-w-xl text-sm leading-relaxed text-muted-foreground">
                Latar warm off-white + aksen teal-sage yang menenangkan —
                dirancang untuk kenyamanan mata pada sesi panjang petugas.
                Warna semantik hanya untuk status laporan dan data chart.
              </p>
            </div>
            <ThemePreviewToggle />
          </header>

          <Tabs defaultValue="spec">
            <TabsList className="mb-8">
              <TabsTrigger value="spec">Spec Sheet</TabsTrigger>
              <TabsTrigger value="components">Komponen</TabsTrigger>
              <TabsTrigger value="interactive">Interaktif</TabsTrigger>
              <TabsTrigger value="compare">Perbandingan</TabsTrigger>
            </TabsList>

            {/* ——— TAB: SPEC ——— */}
            <TabsContent value="spec" className="space-y-12">
              {/* Token warna */}
              <TokenSection title="Token Warna Inti" tokens={CORE_TOKENS} />
              <TokenSection
                title="Token Sidebar"
                tokens={SIDEBAR_TOKENS}
              />
              <TokenSection
                title="Palet Data / Chart"
                tokens={CHART_TOKENS}
              />

              {/* Tipografi */}
              <section className="space-y-4">
                <h2 className="text-lg font-bold text-foreground">
                  Tipografi
                </h2>
                <div className="grid gap-4 lg:grid-cols-2">
                  <Card>
                    <CardHeader>
                      <CardTitle>Heading — Lexend</CardTitle>
                      <CardDescription>
                        Dirancang untuk keterbacaan rendah-stres pada teks
                        panjang.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-2xl font-bold">Laporan Masyarakat</p>
                      <p className="text-xl font-semibold">Verifikasi Kabid</p>
                      <p className="text-lg font-semibold">
                        Dashboard Kabupaten
                      </p>
                      <p className="text-base font-medium">Kelola Pemeriksa</p>
                      <Separator className="my-2" />
                      <p className="text-xs text-muted-foreground">
                        Lexend • wght 300–700 • letter-spacing -0.015em
                      </p>
                    </CardContent>
                  </Card>
                  <Card>
                    <CardHeader>
                      <CardTitle>Body — Source Sans 3</CardTitle>
                      <CardDescription>
                        Terbaca nyaman untuk paragraf panjang dan isian tabel.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <p className="text-base leading-relaxed">
                        Daftar laporan masyarakat yang diteruskan ke OPD Anda
                        beserta tenggat penanganan dan status terkini.
                      </p>
                      <p className="text-sm leading-relaxed text-muted-foreground">
                        Sistem Penanganan Laporan Masyarakat Kabupaten Ponorogo.
                      </p>
                      <p className="font-mono text-xs text-muted-foreground">
                        Kode laporan: LB-2026-09-0127
                      </p>
                      <Separator className="my-2" />
                      <p className="text-xs text-muted-foreground">
                        Source Sans 3 • 15px base • line-height 1.6
                      </p>
                    </CardContent>
                  </Card>
                </div>
              </section>

              {/* Radius & shadow */}
              <section className="space-y-4">
                <h2 className="text-lg font-bold text-foreground">
                  Radius &amp; Bayangan
                </h2>
                <div className="flex flex-wrap items-end gap-4">
                  {[
                    { r: "rounded-sm", label: "sm / 4px" },
                    { r: "rounded-md", label: "md / 6px" },
                    { r: "rounded-lg", label: "lg / 10px" },
                    { r: "rounded-xl", label: "xl / 14px" },
                    { r: "rounded-2xl", label: "2xl / 18px" },
                    { r: "rounded-full", label: "full" },
                  ].map(({ r, label }) => (
                    <div key={r} className="flex flex-col items-center gap-2">
                      <div
                        className={`size-14 bg-primary/20 border border-primary/30 ${r}`}
                      />
                      <span className="text-[11px] text-muted-foreground">
                        {label}
                      </span>
                    </div>
                  ))}
                </div>
                <div className="flex flex-wrap gap-4 pt-2">
                  {[
                    { cls: "shadow-xs", label: "shadow-xs" },
                    { cls: "shadow-sm", label: "shadow-sm" },
                    { cls: "shadow-md", label: "shadow-md" },
                    { cls: "shadow-lg", label: "shadow-lg" },
                  ].map(({ cls, label }) => (
                    <div
                      key={cls}
                      className={`flex size-20 items-center justify-center rounded-xl bg-card ${cls} border border-border`}
                    >
                      <span className="text-[11px] text-muted-foreground">
                        {label}
                      </span>
                    </div>
                  ))}
                </div>
              </section>
            </TabsContent>

            {/* ——— TAB: KOMPONEN ——— */}
            <TabsContent value="components" className="space-y-12">
              {/* Tombol */}
              <section className="space-y-4">
                <h2 className="text-lg font-bold text-foreground">Tombol</h2>
                <div className="flex flex-wrap items-center gap-3">
                  <Button size="xl">Simpan</Button>
                  <Button size="xl" variant="secondary">
                    Batal
                  </Button>
                  <Button size="xl" variant="outline">
                    Lihat Detail
                  </Button>
                  <Button size="xl" variant="ghost">
                    Hapus Filter
                  </Button>
                  <Button size="xl" variant="destructive">
                    Tolak Laporan
                  </Button>
                  <Button size="xl" variant="link">
                    Selengkapnya
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <Button size="sm">Simpan</Button>
                  <Button size="sm" variant="secondary">
                    Batal
                  </Button>
                  <Button size="sm" variant="outline">
                    Filter
                  </Button>
                  <Button size="sm" variant="ghost">
                    Reset
                  </Button>
                  <Button size="sm" variant="destructive">
                    Hapus
                  </Button>
                </div>
                <p className="text-xs text-muted-foreground">
                  Tinggi aksi xl = 44 px — target sentuh minimal AGENTS.md.
                </p>
              </section>

              {/* Status badge */}
              <section className="space-y-4">
                <h2 className="text-lg font-bold text-foreground">
                  Badge Status Laporan
                </h2>
                <div className="flex flex-wrap gap-2">
                  {STATUS_ITEMS.map((item) => (
                    <Badge
                      key={item.label}
                      variant="outline"
                      className={`gap-1.5 font-medium ${item.className}`}
                    >
                      <span aria-hidden="true">{item.icon}</span>
                      {item.label}
                    </Badge>
                  ))}
                </div>
                <p className="text-xs text-muted-foreground">
                  Warna semantik dimuat di atas background warm — label teks
                  memastikan warna bukan satu-satunya penanda.
                </p>
              </section>

              {/* KPI cards */}
              <section className="space-y-4">
                <h2 className="text-lg font-bold text-foreground">
                  Kartu Ringkasan (KPI)
                </h2>
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                  {KPI_ITEMS.map((kpi) => (
                    <Card
                      key={kpi.title}
                      size="sm"
                      className="transition-shadow hover:shadow-md"
                    >
                      <CardHeader>
                        <div className="flex items-center justify-between">
                          <CardDescription>{kpi.title}</CardDescription>
                          <span className="text-primary/70">{kpi.icon}</span>
                        </div>
                      </CardHeader>
                      <CardContent>
                        <p className="text-2xl font-bold tracking-tight">
                          {kpi.value}
                        </p>
                        <p
                          className={`mt-1 text-xs font-medium ${deltaClass(kpi.trend)}`}
                        >
                          {kpi.delta}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>

              {/* Tabel */}
              <section className="space-y-4">
                <h2 className="text-lg font-bold text-foreground">
                  Tabel Laporan
                </h2>
                <Card>
                  <CardContent className="p-0">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Kode</TableHead>
                          <TableHead>Judul Laporan</TableHead>
                          <TableHead>OPD</TableHead>
                          <TableHead>Status</TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {TABLE_ROWS.map((row) => (
                          <TableRow key={row.code}>
                            <TableCell className="font-mono text-xs text-muted-foreground">
                              {row.code}
                            </TableCell>
                            <TableCell className="max-w-[280px] truncate text-foreground">
                              {row.title}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {row.opd}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant="outline"
                                className={`font-medium ${row.tone}`}
                              >
                                {row.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                  </CardContent>
                </Card>
              </section>

              {/* Formulir */}
              <section className="space-y-4">
                <h2 className="text-lg font-bold text-foreground">
                  Formulir &amp; Input
                </h2>
                <Card>
                  <CardHeader>
                    <CardTitle>Tambah Catatan Penanganan</CardTitle>
                    <CardDescription>
                      Tulis tanggapan resmi sebelum menyerahkan ke Kabid.
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div className="space-y-2">
                        <Label htmlFor="preview-petugas">Nama Petugas</Label>
                        <Input
                          id="preview-petugas"
                          placeholder="Cari petugas OPD…"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="preview-tanggal">
                          Tanggal Penanganan
                        </Label>
                        <Input
                          id="preview-tanggal"
                          type="date"
                          defaultValue="2026-09-24"
                        />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="preview-catatan">
                        Catatan Tanggapan{" "}
                        <span className="text-destructive" aria-label="wajib">
                          *
                        </span>
                      </Label>
                      <Textarea
                        id="preview-catatan"
                        placeholder="Tulis ringkasan tindakan yang sudah dilakukan…"
                        rows={3}
                      />
                    </div>
                    <div className="flex items-center gap-3 pt-1">
                      <Button className="flex-1 sm:flex-none" size="xl">
                        Kirim Tanggapan
                      </Button>
                      <Button variant="outline" size="xl">
                        Simpan Draft
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </section>
            </TabsContent>

            {/* ——— TAB: INTERAKTIF ——— */}
            <TabsContent value="interactive">
              <InteractiveComponents />
            </TabsContent>

            {/* ——— TAB: PERBANDINGAN ——— */}
            <TabsContent value="compare">
              <ThemeCompare />
            </TabsContent>
          </Tabs>

          <footer className="mt-16 border-t pt-6 text-center text-xs text-muted-foreground">
            Tema pratinjau — token di{" "}
            <code className="font-mono">
              src/app/globals.css
            </code>{" "}
            · oklch perceptual color space · Lexend + Source Sans 3
          </footer>
        </div>
      </div>
    </div>
  );
}