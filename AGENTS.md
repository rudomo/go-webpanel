<!-- BEGIN:nextjs-agent-rules -->

# This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

# GO Web Panel — Konvensi Wajib

Acuan untuk setiap sesi yang menyentuh repo ini. Patuhi sebelum menulis berkas
apa pun.

> ⚠️ **Next.js 16 + React 19.** Blok di atas bukan basa-basi: versinya lebih
> baru daripada yang diketahui model. Baca `node_modules/next/dist/docs/`
> sebelum memakai API yang Anda kira sudah hafal.

**Panel ini menangani laporan. Nawasara yang mengatur dan memantau.** Halaman
konfigurasi kebijakan, kelola kategori, dan dashboard pantau sudah ada di
Nawasara (paket `nawasara/aspirations`) — jangan dibuat ulang di sini. Yang ada
di sini: petugas OPD menangani laporan, Kabid memverifikasi, dan dashboard
kabupaten untuk pengawas yang tidak punya akun Nawasara.

---

## 1. Bahasa

| Hal | Bahasa |
|---|---|
| Nama variabel, fungsi, komponen, berkas | **Inggris** |
| Komentar | Indonesia |
| Teks yang dilihat petugas | Indonesia |

Sama dengan konvensi paket Nawasara dan aplikasi mobile.

```tsx
// ✅
export function ReportList({ reports }: { reports: Report[] }) {}

// ❌
export function DaftarLaporan({ laporan }: { laporan: Laporan[] }) {}
```

---

## 2. Komponen — shadcn/ui, jangan bikin sendiri

**Sebelum menulis komponen apa pun, cek dulu apakah shadcn/ui sudah punya.**

```bash
npx shadcn@latest add button table dialog badge select
```

| Kebutuhan | Komponen |
|---|---|
| Tombol | `Button` |
| Tabel data | `Table` |
| Modal / dialog | `Dialog`, `AlertDialog` untuk konfirmasi |
| Dropdown | `Select`, `DropdownMenu` |
| Formulir | `Form` + `Input` + `Textarea` + `Label` |
| Lencana status | `Badge` |
| Notifikasi | `Sonner` (toast) |
| Panel samping | `Sheet` |
| Kerangka memuat | `Skeleton` |
| Tab | `Tabs` |

shadcn menyalin kodenya ke `src/components/ui/` — **boleh diubah**, tapi
seperlunya saja. Perubahan di situ tidak ikut saat komponen diperbarui.

Komponen buatan sendiri masuk `src/components/`, bukan `components/ui/`.

---

## 3. Struktur

```
src/
├─ app/                    rute (App Router)
│  ├─ (auth)/              halaman masuk
│  └─ (panel)/             halaman setelah masuk
├─ components/             komponen milik aplikasi
│  └─ ui/                  shadcn — jangan taruh komponen sendiri di sini
├─ features/               satu folder per urusan
│  └─ reports/
│     ├─ api.ts            pemanggilan endpoint
│     ├─ types.ts          bentuk data dari server
│     └─ components/       komponen khusus fitur ini
├─ lib/                    utilitas lintas fitur
│  ├─ api.ts               klien HTTP tunggal
│  ├─ auth.ts              NextAuth + Keycloak
│  └─ logout-blocklist.ts  daftar blokir session back-channel logout
└─ hooks/
```

**Nama folder fitur memakai istilah umum, bukan nama produk.** Fitur pelaporan
bernama `reports` — sama dengan mobile dan paket servernya — meski labelnya di
layar tetap "Lapor Bunda". Label mengikuti pimpinan dan bisa berganti; nama
folder tidak boleh ikut, karena akan menyeret impor dan riwayat git.

---

## 4. Server Component dulu, Client Component seperlunya

**`"use client"` hanya bila benar-benar perlu** — ada state, event handler,
atau hook browser. Menandai halaman sebagai client hanya karena satu tombol di
dalamnya membuat seluruh isi halaman ikut dikirim ke peramban.

```tsx
// ✅ ambil data di server, kirim HTML jadi
export default async function ReportsPage() {
  const reports = await fetchReports();
  return <ReportTable reports={reports} />;   // tabelnya boleh client
}
```

**Token JWT tidak boleh sampai ke peramban lebih dari yang perlu.** Pemanggilan
API yang membawa token staf dilakukan di server, bukan dari komponen client.

---

## 5. Data dari server — jangan percaya bentuknya

Server dapat menambah kolom, dan kolom yang ada dapat bernilai null.

```ts
export type Report = {
  code: string;
  status: ReportStatus;
  title: string;
  opd_name: string | null;      // null bila belum didisposisi
  due_at: string | null;
  village: string | null;       // null bila geocoding gagal
};
```

**Status tak dikenal jangan membuat halaman jatuh.** Server dapat menambah
status; panel lama harus tetap menampilkan sesuatu:

```ts
const STATUS_LABEL: Record<string, string> = {
  submitted: "Terkirim",
  dispatched: "Diteruskan ke OPD",
  in_progress: "Sedang Ditangani",
  awaiting_verification: "Menunggu Pemeriksaan",
  resolved: "Selesai",
  rejected: "Belum Dapat Diproses",
};

// Nilai tak dikenal ditampilkan apa adanya, bukan melempar.
const label = STATUS_LABEL[status] ?? status;
```

Cari lewat `code` (`LB-2026-08-0001`), **bukan `id`** — server tidak pernah
mengirimkannya.

---

## 6. Jaringan

Semua pemanggilan lewat satu klien di `src/lib/api.ts`. Jangan `fetch()`
langsung di komponen.

Klien itu yang menangani token, penyegaran saat 401, batas waktu, dan
penerjemahan galat.

**Pesan galat dari server ditampilkan apa adanya.** Server sudah menuliskannya
untuk dibaca manusia ("Laporan ini sudah diverifikasi Kabid lain."); menggantinya
dengan "Terjadi kesalahan" membuang penjelasan yang sudah benar.

---

## 7. Autentikasi & Logout

Panel menggunakan **NextAuth v5** dengan **Keycloak** (realm `asn-productions`,
client `superapp-panel-dev`). Sesi JWT disimpan di cookie terenkripsi sisi server.

**Back-channel logout** — satu logout dari app lain mempengaruhi panel ini.
Keycloak mengirim POST ke `/api/auth/backchannel-logout` dengan logout token
yang memuat `sid`. SID yang sudah logout dimasukkan ke daftar blokir in-memory
(`src/lib/logout-blocklist.ts`). Saat JWT callback berjalan, SID dicek — bila
terblokir, sesi dianggap null dan user dipaksa login ulang.

> ⚠️ **Konfigurasi di Keycloak admin wajib:**
> - Backchannel Logout URL: `https://<domain>/api/auth/backchannel-logout`
> - Backchannel Logout Session Required: aktif

> ⚠️ **In-memory blocklist** — cukup untuk satu instance. Untuk multi-instance
> (clustered), ganti dengan Redis/database bersama.

---

## 8. Yang server tegakkan, panel ikuti

Panel **bukan** penjaga aturan — server selalu memvalidasi ulang. Tetapi panel
harus mengikuti supaya petugas tidak kena tolak setelah bekerja:

| Aturan | Yang panel lakukan |
|---|---|
| Foto bukti wajib untuk kategori fisik | Tandai wajib di formulir, cegah kirim tanpa foto |
| Satu orang tidak boleh menutup laporannya sendiri | Sembunyikan tombol verifikasi bila petugasnya sendiri |
| Laporan hanya terlihat OPD-nya | Jangan tampilkan penyaring OPD untuk operator |

Menampilkan tombol yang pasti ditolak lebih buruk daripada tidak
menampilkannya — petugas sudah mengetik tanggapan lalu pekerjaannya dibuang.

---

## 9. Keadaan tampilan — keempatnya wajib

Setiap halaman yang mengambil data wajib menangani: **memuat, kosong, gagal,
berhasil.** Halaman yang hanya menangani "berhasil" menampilkan layar putih
saat jaringan bermasalah, dan petugas menyimpulkan panelnya rusak.

Pakai `Skeleton` untuk memuat, komponen `EmptyState` sendiri untuk kosong, dan
galat **wajib punya tombol coba lagi**. Galat tanpa jalan keluar adalah jalan
buntu.

---

## 10. Aksesibilitas & tampilan

- Sasaran sentuh minimal 44 px — panel ini dibuka juga dari tablet di lapangan
- Setiap ikon tanpa teks punya `aria-label`
- **Warna bukan satu-satunya penanda** — status harus punya label teks, bukan
  hanya titik berwarna
- Mode gelap mengikuti shadcn; jangan menulis warna langsung, pakai token tema

---

## 11. Sebelum menyatakan selesai

```bash
npm run lint
npx tsc --noEmit      # wajib bersih, bukan "hanya peringatan"
npm run build
```

Lalu periksa dengan mata:

1. Buka halaman dengan jaringan dimatikan — ada keadaan galat yang jelas?
2. Mode gelap
3. Lebar 1280 px dan 1920 px — panel dipakai di layar kantor
4. Masuk sebagai operator OPD, bukan hanya admin — apakah yang terlihat benar?

---

## 12. Daftar Endpoint Backend & Catatan Izin Spatie

Semua endpoint di bawah menggunakan **JWT pegawai** dari Keycloak. Izin Spatie diperiksa di controller (`can()`), bukan di rute.

| Metode | Path | Deskripsi / Otorisasi |
|---|---|---|
| `GET` | `/api/v1/staff/aspirations/reports` | Daftar laporan OPD — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute. |
| `GET` | `/api/v1/staff/aspirations/reports/verification-queue` | Antrean verifikasi Kabid — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute. |
| `GET` | `/api/v1/staff/aspirations/reports/{code}` | Detail laporan + linimasa + foto — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute. |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/approve` | Kabid menyetujui laporan — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute. |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/evidence` | Unggah foto bukti tanggapan — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute. |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/reject` | Kabid mengembalikan laporan — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute. |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/start` | Mulai menangani laporan — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute. |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/submit` | Serahkan laporan ke Kabid — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute. |

---

## 13. Yang sengaja BELUM ada

| Hal | Keadaan |
|---|---|
| **Server MinIO** | Belum berdiri. Foto tidak akan tampil sampai ada |
| **Data laporan nyata** | Produksi masih 0 laporan; pakai data contoh |
| **Angka SLA final** | Masih sementara, menunggu rapat OPD |
