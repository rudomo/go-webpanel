<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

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

⚠️ **Backend acuan aplikasi ini: repo `nawasara-dev`** (bersanding dengan repo
ini di `D:\applications\Herd\nawasara-dev`). Bila perlu memastikan endpoint,
nama permission Spatie, atau perilaku otorisasi server, **baca kode di repo
itu** — jangan menebak dari panel, docs, atau repo lain di direktori yang sama.
Daftar endpoint di `docs/PRD.md` dan `AGENTS.md` hanya catatan pemakaian panel,
bukan sumber kebenaran.

---

## Development Workflow

For every feature request, follow this workflow:

### 1. Understand

Read the relevant requirements from:

- docs/PRD.md
- docs/ARCHITECTURE.md
- docs/PLAN.md

## 1. Bahasa

| Hal                               | Bahasa      |
| --------------------------------- | ----------- |
| Nama variabel, fungsi, komponen   | **Inggris** |
| **Nama berkas, folder, dan rute** | **Inggris** |
| Komentar                          | Indonesia   |
| Teks yang dilihat petugas         | Indonesia   |

Sama dengan konvensi paket Nawasara dan aplikasi mobile.

```tsx
// ✅
export function ReportList({ reports }: { reports: Report[] }) {}

// ❌
export function DaftarLaporan({ laporan }: { laporan: Laporan[] }) {}
```

**Rute ikut aturan ini**, dan itu yang paling mudah terlewat karena rute
terlihat seperti teks yang dilihat petugas — padahal ia jalur, bukan label.
`/verifikasi` sempat lolos di antara `/login`, `/dashboard`, dan `/reports`.

```
✅  /verification   dengan label sidebar "Verifikasi"
❌  /verifikasi     label dan jalur sama-sama Indonesia
```

Yang dilihat petugas adalah **labelnya**, dan label tetap Bahasa Indonesia.
Mengubah rute setelah dipakai berarti menyalin ulang setiap tautan, penanda
halaman, dan rujukan di dokumen — jadi benar sejak awal lebih murah.

⚠️ **Istilah lembaga dan singkatan resmi TIDAK diterjemahkan.** `opd`, `sla`,
`nik` dipakai apa adanya — itu kosakata domain, bukan kata Indonesia yang belum
sempat diinggriskan.

**Nama jabatan berbeda halnya: pakai PERANNYA dalam alur.** Komponen pemilih
verifikator bernama `ValidatorSearch`, bukan `KabidSearch` — yang penting di
situ adalah siapa yang memeriksa hasil penanganan, dan peran itu tidak selalu
dipegang Kepala Bidang di setiap OPD. Labelnya tetap menyebut "Kabid", karena
itu istilah yang dipakai di kantor.

⚠️ **Yang datang dari sistem lain tetap apa adanya.** Nama izin dari server
(`aspirations.report.verify`, `aspirations.verifier.manage`, dibaca lewat
`GET /me`) bukan pilihan penamaan panel ini. Menyalinnya dengan ejaan lain
membuat `canVerifyReports` mengembalikan false untuk semua orang, dan
verifikator kehilangan tombolnya tanpa satu pun pesan galat.

---

## 2. Komponen — shadcn/ui, jangan bikin sendiri

**Sebelum menulis komponen apa pun, cek dulu apakah shadcn/ui sudah punya.**

```bash
npx shadcn@latest add button table dialog badge select
```

| Kebutuhan       | Komponen                                 |
| --------------- | ---------------------------------------- |
| Tombol          | `Button`                                 |
| Tabel data      | `Table`                                  |
| Modal / dialog  | `Dialog`, `AlertDialog` untuk konfirmasi |
| Dropdown        | `Select`, `DropdownMenu`                 |
| Formulir        | `Form` + `Input` + `Textarea` + `Label`  |
| Lencana status  | `Badge`                                  |
| Notifikasi      | `Sonner` (toast)                         |
| Panel samping   | `Sheet`                                  |
| Kerangka memuat | `Skeleton`                               |
| Tab             | `Tabs`                                   |

shadcn menyalin kodenya ke `src/components/ui/` — **boleh diubah**, tapi
seperlunya saja. Perubahan di situ tidak ikut saat komponen diperbarui.

Komponen buatan sendiri masuk `src/components/`, bukan `components/ui/`.

---

## 3. Struktur

```
src/
├─ app/                    rute (App Router)
│  ├─ (auth)/              halaman masuk (/login)
│  ├─ (panel)/             setelah masuk: / → redirect /dashboard, /reports (detail sebaris), /verification, /dashboard
│  └─ api/                 route handler: auth/[...nextauth], auth/backchannel-logout, reports, opd/employees, photos
├─ components/             komponen milik aplikasi
│  └─ ui/                  shadcn — jangan taruh komponen sendiri di sini
├─ features/               satu folder per urusan
│  ├─ reports/             api.ts, types.ts, components/
│  └─ dashboard/           api.ts, types.ts, components/
├─ lib/                    utilitas lintas fitur
│  ├─ api.ts               klien HTTP tunggal (server: URL penuh; client: path relatif via rewrite)
│  ├─ auth.ts              NextAuth + Keycloak, refresh token, blokir back-channel logout
│  ├─ jabatan.ts           parse + cocokkan GO_ALLOWED_JABATAN (awalan, case-insensitive)
│  └─ logout-blocklist.ts  daftar blokir session back-channel logout
├─ proxy.ts                gerbang auth — di Next 16 ini pengganti middleware.ts
└─ types/
   └─ next-auth.d.ts       perluasan tipe Session/JWT (accessToken, sid, dsb.)
```

> ℹ️ **`src/proxy.ts` adalah `middleware.ts` versi Next 16.** Jangan membuat
> `middleware.ts` baru. Matcher-nya mengecualikan `/api`, supaya route handler
> seperti `backchannel-logout` tetap terbuka tanpa auth.

**Nama folder fitur memakai istilah umum, bukan nama produk.** Fitur pelaporan
bernama `reports` — sama dengan mobile dan paket servernya — meski labelnya di
layar bisa berubah (kini "Panel Aduan"). Label mengikuti pimpinan dan bisa
berganti; nama folder tidak boleh ikut, karena akan menyeret impor dan riwayat
git.

---

## 4. Server Component dulu, Client Component seperlunya

**`"use client"` hanya bila benar-benar perlu** — ada state, event handler,
atau hook browser. Menandai halaman sebagai client hanya karena satu tombol di
dalamnya membuat seluruh isi halaman ikut dikirim ke peramban.

```tsx
// ✅ ambil data di server, kirim HTML jadi
export default async function ReportsPage() {
  const reports = await fetchReports();
  return <ReportTable reports={reports} />; // tabelnya boleh client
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
  opd_name: string | null; // null bila belum didisposisi
  due_at: string | null;
  village: string | null; // null bila geocoding gagal
};
```

**Status tak dikenal jangan membuat halaman jatuh.** Server dapat menambah
status; panel lama harus tetap menampilkan sesuatu:

```ts
const STATUS_LABEL: Record<string, string> = {
  dispatched: 'Diteruskan ke OPD',
  in_progress: 'Sedang Ditangani',
  awaiting_verification: 'Menunggu Pemeriksaan',
  resolved: 'Selesai',
  rejected: 'Belum Dapat Diproses',
};

// Nilai tak dikenal ditampilkan apa adanya, bukan melempar.
const label = STATUS_LABEL[status] ?? status;
```

Cari lewat `code` (`LB-2026-08-0001`), **bukan `id`** — server tidak pernah
mengirimkannya.

Tipe data di `src/features/reports/types.ts` disalin dari tangkapan respons
server sungguhan di `docs/fixtures/reports-response.json`. Status yang ada di sana
bahkan belum semua masuk `STATUS_LABEL` — bukti betapa cepat skema berubah.

---

## 6. Jaringan

Semua pemanggilan lewat satu klien di `src/lib/api.ts`. Jangan `fetch()`
langsung di komponen.

Klien itu yang menyelipkan `Authorization` header (token diteruskan sebagai
argumen), menetapkan batas waktu 30 detik, dan menerjemahkan galat. Ia **tidak
menyegarkan token** — penyegaran dilakukan callbacks di `src/lib/auth.ts`
saat `expiresAt` hampir habis; 401 yang sesungguhnya ditampilkan apa adanya.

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
>
> - Backchannel Logout URL: `https://<domain>/api/auth/backchannel-logout`
> - Backchannel Logout Session Required: aktif

> ⚠️ **In-memory blocklist** — cukup untuk satu instance. Untuk multi-instance
> (clustered), ganti dengan Redis/database bersama.

---

## 8. Yang server tegakkan, panel ikuti

Panel **bukan** penjaga aturan — server selalu memvalidasi ulang. Tetapi panel
harus mengikuti supaya petugas tidak kena tolak setelah bekerja:

| Aturan                                               | Yang panel lakukan                                                                                                                                                                                                                                                          |
| ---------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Foto bukti wajib untuk kategori fisik                | Tandai wajib di formulir, cegah kirim tanpa foto                                                                                                                                                                                                                            |
| Satu orang tidak boleh menutup laporannya sendiri    | Sembunyikan tombol verifikasi bila petugasnya sendiri                                                                                                                                                                                                                       |
| Verifikasi hanya untuk peran Kabid                   | Menu/badge/menit verifikasi lewat `canVerifyReports()` (`src/lib/roles.ts`); peran dikonfigurasi env `KABID_ROLES` (bawaan `kabid`)                                                                                                                                         |
| Laporan hanya terlihat OPD-nya                       | Jangan tampilkan penyaring OPD untuk operator                                                                                                                                                                                                                               |
| Akses GO Dashboard hanya untuk role/jabatan tertentu | Cek saat `signIn` DAN tiap request panel lewat `src/proxy.ts`, memakai `src/lib/go-access.ts`; daftar dari `GO_ALLOWED_ROLES` lalu `GO_ALLOWED_JABATAN`. Ditolak → `/api/auth/revoke-access` → `/login?error=AccessDenied` + modal; cookie NextAuth dihapus, sesi SSO tetap |
| Laporan Warga hanya untuk `GO_ALLOWED_ROLES`         | Menu dan halaman `/reports` hanya untuk pegawai yang lolos lewat role. Jabatan-only dialihkan ke `/dashboard`; `GET /api/reports/{code}` menjawab 403. Tautan ke `/reports` di dashboard ikut disembunyikan                                                                 |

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

| Metode | Path                                                   | Deskripsi / Otorisasi                                                                                                |
| ------ | ------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `GET`  | `/api/v1/staff/aspirations/me`                         | Acuan peran/izin dan jabatan pemanggil — JWT pegawai, middleware `api.staff.identity` (tanpa baris `users` pun 200). |
| `GET`  | `/api/v1/staff/aspirations/reports`                    | Daftar laporan OPD — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute.                      |
| `GET`  | `/api/v1/staff/aspirations/reports/verification-queue` | Antrean verifikasi Kabid — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute.                |
| `GET`  | `/api/v1/staff/aspirations/reports/{code}`             | Detail laporan + linimasa + foto — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute.        |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/approve`     | Kabid menyetujui laporan — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute.                |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/evidence`    | Unggah foto bukti tanggapan — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute.             |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/reject`      | Kabid mengembalikan laporan — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute.             |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/start`       | Mulai menangani laporan — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute.                 |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/submit`      | Serahkan laporan ke Kabid — JWT pegawai. Izin Spatie diperiksa di controller (`can()`), bukan di rute.               |
| `GET`  | `/api/v1/staff/registry/me`                            | Identitas pemanggil dari Registry: `nip`, `name`, `opd`, `simas` — JWT pegawai, middleware `api.staff.identity`.    |
| `GET`  | `/api/v1/staff/registry/opd/employees?q=&page=`        | Rekan satu OPD pemanggil dari direktori SIMAS (25/halaman). Dipakai halaman Kelola Pemeriksa (pengajuan petugas/pemeriksa); panel menyaring jabatan dengan `GO_ALLOWED_JABATAN`. |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/notes`       | Catatan internal antar-petugas; tanpa ubah status, tak terlihat warga.                                               |
| `POST` | `/api/v1/staff/aspirations/reports/{code}/reroute`     | Alihkan laporan salah tujuan ke OPD lain (izin `aspirations.report.reassign`).                                       |
| `GET`  | `/api/v1/staff/aspirations/opds`                       | **Deprecated** — pakai `GET /api/v1/staff/registry/opds` (terbuka untuk semua pegawai).                              |
| `GET`  | `/api/v1/staff/aspirations/opd/members`                | Anggota aktif OPD pemanggil + `is_verifier`; izin `aspirations.verifier.manage`.                                     |
| `POST` / `DELETE` | `/api/v1/staff/aspirations/opd/members/{id}/verifier` | Tetapkan/cabut pemeriksa (`lapor-opd-kabid`); izin `aspirations.verifier.manage`. Lihat catatan by-NIP di bawah. |
| `GET` / `POST` | `/api/v1/staff/aspirations/opd/member-requests`  | Pengajuan petugas baru OPD; disetujui admin Registry di Nawasara. Izin `aspirations.verifier.manage`.              |
| `GET`  | `/api/v1/staff/aspirations/opd/employees?q=&page=`     | Pegawai OPD + status petugas/pengajuan (`officer_role`, `pending_role`); izin `aspirations.verifier.manage`.         |
| `GET`  | `/api/v1/staff/aspirations/verifiers?search=`          | Calon pemeriksa; `meta.reason` = `no_match` / `no_verifier_in_opd`.                                                  |
| `GET`  | `/api/v1/staff/aspirations/dashboard/summary?period=YYYY-MM\|all` | Ringkasan dashboard OPD; field `dispatched` belum ada di HEAD backend (lihat catatan di bawah).          |

> ℹ️ **Acuan versi backend:** package `nawasara/aspirations` **v0.9.23** (commit `2608cdc`, 15 Des 2026).
> Package ini punya repo git terpisah di `nawasara-dev/packages/nawasara-aspirations`
> (di-ignore oleh repo utama `nawasara-dev`). Baca riwayat di sana, bukan di repo utama.

> ℹ️ **`/me` adalah acuan peran dan jabatan petugas yang sedang login.**
> Respons `data` memuat `sub`, `nip`, `name`, `email`, `is_petugas`, `roles`,
> `permissions` (hanya yang berawalan `aspirations.`), `opd`, `scope`
> (`all`/`opd`/`none`), `is_verifier`, dan `simas` (`jabatan`,
> `jenis_jabatan`, `skpd`, `unit`, `synced_at`). Sumbernya
> berbeda: `roles`/`permissions` dari Spatie di basis data Nawasara (bukan
> klaim JWT), `opd`/`scope` dari keanggotaan, jabatan dari direktori SIMAS.
> `is_petugas` berarti punya `aspirations.report.view`. Endpoint ini sengaja
> tanpa middleware izin supaya bisa dipakai untuk menanyakan izin. Panel kini
> memakainya untuk gerbang GO Dashboard, kartu identitas modal, kartu
> **Perangkat Daerah** di sidebar (`opd.name`, fallback `simas.skpd`), alasan
> akses menu Verifikasi (hanya `jabatan`), dan tombol verifikasi
> (`aspirations.report.verify`). Peran di sesi (`src/lib/roles.ts`) tetap
> berasal dari JWT — jangan mengira keduanya selalu sama, dan jangan memakainya
> untuk membuka menu Verifikasi. Rujukan implementasi: `packages/nawasara-aspirations/src/Http/Api/StaffMeController.php`
> di repo `nawasara-dev`.
>
> ℹ️ **Ringkasan dashboard memakai `GET /dashboard/summary`**, bukan lagi
> agregasi 30 halaman `GET /reports`. Kartu status (**Laporan Masuk** =
> `dispatched`, **Sedang Ditangani** = `in_progress`, **Menunggu Pemeriksaan**
> = `awaiting_verification`) menghitung laporan berstatus itu milik OPD pemakai,
> **mengikuti periode terpilih** (bawaan **Semua Periode**). Panel
> menghitungnya sendiri lewat `fetchStatusCount()` (`src/features/dashboard/api.ts`)
> dari `GET /reports?status=...` — bukan dari `summary.dispatched` (belum ada di
> HEAD backend; hanya di stash lokal `87eaf95`, tidak disaring periode) atau
> `summary.in_progress` (di backend berisi `OPEN_STATUSES`, gabungan beberapa
> status). Kartu **Selesai** memakai `summary.resolved` (sudah tepat dan
> terfilter periode); persentasenya dihitung terhadap laporan **belum selesai**
> `summary.total − summary.resolved` (resolved tidak masuk penyebut). Kartu
> **Lewat Batas Waktu** mencakup semua status kecuali `resolved`:
> `summary.overdue` (batas respons + batas selesai pada status `OPEN_STATUSES`)
> ditambah `awaiting_verification` yang lewat **batas verifikasi**
> (`fetchOverdueVerificationCount()`, flag `sla.verification_overdue`) dan
> `rejected` yang telat (`fetchOverdueRejectedCount()`, flag
> `response_overdue`/`resolution_overdue`). Untuk periode bulanan panel
> memindai daftar (25
> baris/halaman, `per_page` diabaikan backend; batas 20 halaman) dan mencocokkan
> `sla.received_at`. Butuh izin `aspirations.report.view`; bila gagal kartu
> status tampil 0 tanpa menjatuhkan dashboard.
>
> ℹ️ **Penetapan pemeriksa by NIP (v0.9.23).** `{id}` pada
> `POST|DELETE .../opd/members/{id}/verifier` boleh ID user Nawasara **atau NIP
> 18 digit**. Lewat NIP: SIMAS menentukan OPD (bukan ketikan admin), akun dibuat
> dari Keycloak lalu ditautkan + diberi peran `lapor-opd-kabid` tanpa
> persetujuan Registry. Respons assign `{ id, nip, is_verifier, provisioned }`;
> revoke `{ id, nip, is_verifier, membership_deactivated }` (keanggotaan
> dinonaktifkan bila peran pemeriksa satu-satunya alasan). Galat: `404` (tidak
> ada / OPD lain), `422 no_kisara_account`, `409 linked_to_other_opd`, `422`
> bila pemeriksa terakhir OPD. Panel saat ini masih mengirim ID numerik
> (`src/features/team/api.ts`).
>
> ℹ️ **Bukti & serah-terima (v0.9.22).** Foto bukti hanya diterima saat status
> `in_progress` (`422 evidence_closed`), tidak lagi butuh tanggapan pengunggah
> sendiri. `POST /submit` menerima `verifier_nip` (18 digit; `verifier_id`
> menang bila keduanya dikirim). Panel sudah mengirim keduanya.
>
> ℹ️ **`/opds` deprecated.** Pindah ke `GET /api/v1/staff/registry/opds`
> (terbuka untuk semua pegawai). Panel masih memanggil `/opds` lewat
> `fetchOpds()` di `src/features/reports/api.ts`.
>
> ℹ️ Pemilih verifikator pada modal serah-terima memakai daftar pemeriksa yang
> sudah ditetapkan (`GET /api/v1/staff/aspirations/verifiers`, lewat
> `fetchVerifiers()` di `src/features/reports/api.ts`) — bukan lagi daftar
> jabatan SIMAS/`GO_ALLOWED_JABATAN`. Endpoint `/api/opd/employees` tetap
> dipakai halaman Kelola Pemeriksa untuk pengajuan petugas/pemeriksa.
> `KABID_API_TOKEN` dan route `/api/keycloak-users` sudah tidak dipakai — jangan
> dihidupkan kembali.

---

## 13. Yang sengaja BELUM ada

| Hal                    | Keadaan                                          |
| ---------------------- | ------------------------------------------------ |
| **Server MinIO**       | Belum berdiri. Foto tidak akan tampil sampai ada |
| **Data laporan nyata** | Produksi masih 0 laporan; pakai data contoh      |
| **Angka SLA final**    | Masih sementara, menunggu rapat OPD              |

## 14. Setiap perubahan harus:

1. diperiksa
2. dites
3. tidak merusak fitur existing
