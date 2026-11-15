# GO Web Panel

Panel Aduan — panel web untuk petugas OPD menangani laporan masyarakat,
bagian dari GO, super-apps warga Kabupaten Ponorogo.

Konvensi kode: [`AGENTS.md`](AGENTS.md). Baca sebelum menulis kode.

---

## Untuk siapa

| Peran                      | Yang dikerjakan di sini                                                                        |
| -------------------------- | ---------------------------------------------------------------------------------------------- |
| **Petugas OPD**            | Membaca laporan yang masuk ke OPD-nya, menanggapi, mengunggah foto bukti, menyerahkan ke Kabid |
| **Kabid**                  | Memeriksa hasil tindak lanjut lalu menyetujui atau mengembalikan                               |
| **Inspektorat & pengawas** | Dashboard kabupaten — kepatuhan SLA lintas-OPD                                                 |

**Yang TIDAK ada di sini:** pengaturan kebijakan, kelola kategori, dan
pemantauan untuk admin Nawasara. Semua itu sudah ada di Nawasara sendiri
(paket `nawasara/aspirations`, menu Ponorogo Hub). Panel ini khusus penanganan
laporan.

---

## Susunannya

```
Petugas OPD ─┐
             ├─► go-webpanel ─► API Nawasara ─► basis data
Warga (app) ─┘                  (satu-satunya pintu)
```

Panel **tidak menyentuh basis data langsung**. Seluruh data lewat API, sehingga
aturan bisnis tetap satu tempat: aplikasi warga dan panel staf menaati aturan
yang sama karena melewati jalur yang sama.

Masuk lewat **Keycloak realm ASN** (`asn-productions`) — akun yang sama dengan
aplikasi Pemkab lain. Token JWT-nya diterima middleware `api.staff`.

---

## Menjalankan

```bash
npm install
cp .env.example .env.local     # isi nilainya
npm run dev
```

Buka http://localhost:3000

---

## Deploy

Produksi berjalan lewat **GHCR**: GitHub Actions membangun image setiap kali
ada push ke `main`, lalu server menariknya dengan `docker compose`. Server
tidak pernah menjalankan `docker build`.

Menyiapkan `godash` di belakang Cloudflare Tunnel (port `8300`, tanpa nginx),
termasuk konfigurasi Keycloak, pembaruan, rollback, dan troubleshooting:

> 📦 **[`docs/DEPLOY.md`](docs/DEPLOY.md)**

Untuk pengembangan lokal dengan Docker, tetap pakai `docker-compose.yml`
(`docker compose up --build`).

---

## Dibangun dengan

- **Next.js 16** (App Router) + **React 19**
- **TypeScript**
- **Tailwind CSS 4** + **shadcn/ui** (preset Nova, ikon Lucide)
- **NextAuth** untuk Keycloak

> ⚠️ Next.js 16 punya perubahan besar dari versi sebelumnya. Rujuk
> `node_modules/next/dist/docs/` bila ragu, bukan ingatan tentang Next.js 14.

---

## Keadaan sekarang (15 November 2026)

| Halaman | Isi |
|---|---|
| **Dasbor** | Ringkasan SLA per periode |
| **Laporan** | Daftar laporan OPD, detail, Mulai Penanganan, Serahkan ke Kabid (dengan foto bukti), catatan internal, alihkan ke OPD lain |
| **Verifikasi** | Antrean Kabid: setujui atau kembalikan |
| **Kelola Pemeriksa** (`/team`) | Admin OPD menetapkan/mencabut Kabid di OPD-nya, dan mengajukan petugas baru — butuh peran Nawasara `lapor-opd-admin` |

Masuk lewat Keycloak sudah jalan, dan seluruh 14 endpoint staf Nawasara
terpakai.

### Siapa bisa apa — diatur di Nawasara, bukan di sini

| Peran Nawasara | Bisa |
|---|---|
| `lapor-opd-operator` | Melihat dan menangani laporan OPD-nya |
| `lapor-opd-kabid` | + memeriksa (setujui/kembalikan), alihkan laporan ke OPD lain |
| `lapor-opd-admin` | Melihat, menangani, alihkan ke OPD lain, menetapkan Kabid, mengajukan petugas baru |

⚠️ Selain peran, akun harus **tertaut ke OPD-nya** di Nawasara (Registry Aset
→ Keanggotaan OPD). Tanpa tautan, akun melihat NOL laporan — disengaja
(fail-closed). Admin OPD **tidak** dapat menautkan pegawai sendiri: menarik
pegawai ke OPD berarti menarik seluruh laporan yang dilihatnya.

### Yang perlu diingat saat menyunting

- Isi `body` pada Mulai Penanganan dan Serahkan ke Kabid adalah **tanggapan
  publik** — tampil di linimasa aplikasi warga. Jangan mengirim nama status.
- Unggah bukti + serahkan hanya lewat `submitWithEvidence()` di
  `features/reports/api.ts`. Di sana ada jalur cadangan untuk akun yang belum
  punya tanggapan di laporan itu (server menjawab 422 `response_required`).

### Alihkan ke OPD lain (keputusan 15 Nov 2026)

Admin OPD dan Kabid. SLA **tidak** dimulai ulang, warga diberi tahu, dan
alasannya menjadi catatan internal untuk OPD tujuan.

### Pengajuan petugas baru

Admin OPD **mengajukan** NIP + peran di Kelola Pemeriksa; admin Registry
Nawasara **menyetujui** di Registry Aset → Pengajuan Petugas. Persetujuan
membuat akun bila belum ada, menautkan ke OPD pengaju, dan memberi peran.
Admin OPD tetap tidak dapat menautkan sendiri.
