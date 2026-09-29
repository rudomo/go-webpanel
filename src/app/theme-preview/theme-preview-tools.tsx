"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { useTheme } from "next-themes";
import { Moon, Sun } from "lucide-react";

/* ------------------------------------------------------------------ */
/* TOKEN DEFINITIONS                                                    */
/* ------------------------------------------------------------------ */

export const CORE_TOKENS: Array<[string, string]> = [
  ["--background", "Latar halaman"],
  ["--foreground", "Teks utama"],
  ["--card", "Kartu"],
  ["--card-foreground", "Teks di kartu"],
  ["--primary", "Aksen / tombol aksi"],
  ["--primary-foreground", "Teks di tombol aksi"],
  ["--secondary", "Tombol sekunder"],
  ["--secondary-foreground", "Teks sekunder"],
  ["--muted", "Area redup"],
  ["--muted-foreground", "Teks redup"],
  ["--accent", "Hover halus"],
  ["--accent-foreground", "Teks aksen"],
  ["--destructive", "Aksi berbahaya"],
  ["--border", "Garis pemisah"],
  ["--ring", "Ring fokus"],
];

export const SIDEBAR_TOKENS: Array<[string, string]> = [
  ["--sidebar", "Latar sidebar"],
  ["--sidebar-foreground", "Teks sidebar"],
  ["--sidebar-primary", "Aksen sidebar"],
  ["--sidebar-primary-foreground", "Teks aksen sidebar"],
  ["--sidebar-accent", "Hover item sidebar"],
  ["--sidebar-accent-foreground", "Teks item aktif"],
  ["--sidebar-border", "Batas sidebar"],
];

export const CHART_TOKENS: Array<[string, string]> = [
  ["--chart-1", "Teal — seri utama"],
  ["--chart-2", "Cornflower — seri 2"],
  ["--chart-3", "Amber — seri 3"],
  ["--chart-4", "Dusty rose — seri 4"],
  ["--chart-5", "Sage green — seri 5"],
];

/* ------------------------------------------------------------------ */
/* useMounted — hindari hydration mismatch                             */
/* ------------------------------------------------------------------ */

const emptySubscribe = () => () => {};

function useMounted() {
  return useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
}

/* ------------------------------------------------------------------ */
/* ThemePreviewToggle                                                   */
/* ------------------------------------------------------------------ */

export function ThemePreviewToggle() {
  const { theme, setTheme } = useTheme();
  const mounted = useMounted();
  const isDark = mounted && theme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
      className="inline-flex h-11 items-center gap-2 rounded-xl border bg-card px-4 text-sm font-semibold shadow-xs transition-colors hover:bg-accent"
    >
      {isDark ? (
        <Sun className="size-4" aria-hidden="true" />
      ) : (
        <Moon className="size-4" aria-hidden="true" />
      )}
      {isDark ? "Mode Terang" : "Mode Gelap"}
    </button>
  );
}

/* ------------------------------------------------------------------ */
/* TokenSwatch                                                          */
/* ------------------------------------------------------------------ */

// Dijalankan di dalam scope .theme-preview — variabel custom diwariskan ke sini,
// jadi getComputedStyle pada elemen swatch mengembalikan nilai token yang benar.
function TokenSwatch({ variable, label }: { variable: string; label: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [value, setValue] = useState("");

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    const read = () => {
      setValue(getComputedStyle(el).getPropertyValue(variable).trim());
    };
    read();

    // Ganti terang/gelap mengubah class <html>; baca ulang saat itu terjadi.
    const observer = new MutationObserver(read);
    observer.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["class"],
    });
    return () => observer.disconnect();
  }, [variable]);

  return (
    <div
      ref={ref}
      className="flex items-center gap-3 rounded-xl border bg-card p-3 transition-shadow hover:shadow-sm"
    >
      <div
        className="size-10 shrink-0 rounded-lg border border-border shadow-inner"
        style={{ backgroundColor: value || "transparent" }}
        aria-hidden="true"
      />
      <div className="min-w-0">
        <p className="truncate font-mono text-[11px] text-muted-foreground">
          {variable}
        </p>
        <p className="truncate text-sm font-semibold text-foreground">
          {value || "—"}
        </p>
        <p className="truncate text-xs text-muted-foreground">{label}</p>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* TokenSection                                                         */
/* ------------------------------------------------------------------ */

export function TokenSection({
  title,
  tokens,
}: {
  title: string;
  tokens: Array<[string, string]>;
}) {
  return (
    <section className="space-y-3">
      <h2 className="text-lg font-bold text-foreground">{title}</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {tokens.map(([variable, label]) => (
          <TokenSwatch key={variable} variable={variable} label={label} />
        ))}
      </div>
    </section>
  );
}

/* ------------------------------------------------------------------ */
/* ThemeCompare — tabel ringkas perubahan dari Slate Tenang → Sage Warm */
/* ------------------------------------------------------------------ */

const COMPARISON_ROWS = [
  {
    aspect: "Background (light)",
    before: "#F6F7F9 — cool gray",
    after: "oklch(97.8% 0.005 90) — warm ivory",
    rationale: "Warm tint mengurangi kelelahan cahaya biru",
  },
  {
    aspect: "Background (dark)",
    before: "#0F172A — blue-navy keras",
    after: "oklch(16% 0.010 258) — warm charcoal",
    rationale: "Charcoal lebih nyaman dari navy pekat",
  },
  {
    aspect: "Primary / aksen",
    before: "#0F172A — monokrom hitam",
    after: "oklch(52% 0.12 172) — teal-600",
    rationale: "Teal menenangkan, tidak agresif seperti biru/hitam",
  },
  {
    aspect: "Primary (dark)",
    before: "#E2E8F0 — near-white",
    after: "oklch(68% 0.14 172) — teal-400",
    rationale: "Warna penanda jelas tanpa menyilaukan",
  },
  {
    aspect: "Muted foreground",
    before: "#55606E — cool",
    after: "oklch(48% 0.014 258) — warm-cool",
    rationale: "Sedikit warm agar tidak terasa dingin",
  },
  {
    aspect: "Border",
    before: "#E4E7EC — abu netral",
    after: "oklch(89% 0.007 90) — warm stone",
    rationale: "Selaras dengan latar warm ivory",
  },
  {
    aspect: "Font ukuran dasar",
    before: "14px (default browser)",
    after: "15px",
    rationale: "Lebih mudah dibaca tanpa zoom di layar kantor",
  },
  {
    aspect: "Line-height body",
    before: "1.5 (Tailwind default)",
    after: "1.6",
    rationale: "Teks lebih lapang → lebih nyaman dibaca lama",
  },
  {
    aspect: "Color space",
    before: "Hex literal (#...)",
    after: "oklch(L% C H)",
    rationale: "Perceptually uniform — dark mode konsisten secara visual",
  },
];

export function ThemeCompare() {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-foreground">
          Perbandingan: Slate Tenang → Sage Warm
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Setiap perubahan disertai alasan berbasis ergonomi tampilan.
        </p>
      </div>
      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b bg-muted/50">
              <th className="px-4 py-3 text-left font-semibold text-foreground">
                Aspek
              </th>
              <th className="px-4 py-3 text-left font-semibold text-foreground">
                Sebelum (Slate Tenang)
              </th>
              <th className="px-4 py-3 text-left font-semibold text-primary">
                Sesudah (Sage Warm)
              </th>
              <th className="px-4 py-3 text-left font-semibold text-foreground">
                Alasan
              </th>
            </tr>
          </thead>
          <tbody>
            {COMPARISON_ROWS.map((row, i) => (
              <tr
                key={row.aspect}
                className={`border-b last:border-0 ${i % 2 === 0 ? "" : "bg-muted/30"}`}
              >
                <td className="px-4 py-3 font-medium text-foreground">
                  {row.aspect}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-muted-foreground">
                  {row.before}
                </td>
                <td className="px-4 py-3 font-mono text-xs text-primary">
                  {row.after}
                </td>
                <td className="px-4 py-3 text-xs text-muted-foreground">
                  {row.rationale}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 text-sm">
        <p className="font-semibold text-primary">
          Prinsip utama: Warna hanya milik data
        </p>
        <p className="mt-1 text-muted-foreground">
          Chrome UI (background, kartu, sidebar) tetap netral warm. Warna
          semantik — teal untuk primer, merah untuk destruktif — dan warna
          kategoris chart adalah satu-satunya tempat warna &quot;berbicara&quot;.
          Pendekatan ini membuat petugas OPD dapat langsung membaca status
          laporan tanpa terganggu oleh chrome yang berwarna.
        </p>
      </div>
    </section>
  );
}