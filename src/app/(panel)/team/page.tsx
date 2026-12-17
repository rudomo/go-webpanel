import { Suspense } from 'react';
import { ShieldAlert } from 'lucide-react';
import { auth } from '@/lib/auth';
import { fetchMe } from '@/features/account/api';
import { fetchOpdMembers, fetchOpdEmployees, type OpdEmployeeResult } from '@/features/team/api';
import { OpdEmployeeDirectory } from '@/features/team/components/opd-employee-directory';
import { ErrorState } from '@/components/error-state';
import { EmptyState } from '@/components/empty-state';
import { RetryButton } from '@/components/retry-button';
import { TableLoadingState } from '@/components/loading-state';

/**
 * Kelola Pemeriksa — admin OPD menetapkan siapa yang boleh memverifikasi.
 *
 * ⚠️ **Ada supaya tim Nawasara tidak perlu menetapkannya untuk seluruh
 * kabupaten.** Ponorogo punya 21 kecamatan dan puluhan OPD; bila setiap mutasi,
 * pensiun, dan rotasi jabatan menjadi tiket ke tim pusat, laporan menggantung
 * selama menunggu — dan SLA-nya terus berjalan.
 *
 * ⚠️ **Selalu terbatas pada OPD petugas.** Server yang menentukannya lewat
 * `MembershipResolver`, bukan parameter dari panel, jadi admin Dinas PU tidak
 * dapat menyentuh pegawai Dinas Kesehatan.
 *
 * ⚠️ **Penautan pegawai ke OPD hanya dari direktori SIMAS.** Sejak backend
 * v0.9.23 admin OPD dapat menetapkan Kabid langsung lewat NIP 18 digit:
 * server membuat akun dari Keycloak, menautkannya ke OPD pemanggil, lalu
 * memberi peran `lapor-opd-kabid` tanpa persetujuan Registry. Yang menjaga:
 * OPD sasaran diambil dari SIMAS, bukan ketikan admin — pegawai dinas lain
 * ditolak 404 dan pegawai yang masih tertaut OPD lain ditolak 409. Jabatan
 * struktural tidak disyaratkan. Mutasi tetap milik admin Registry; pegawai di
 * luar SIMAS tetap lewat pengajuan.
 */
type SearchParams = { q?: string | string[]; page?: string | string[] };

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? '';
}

async function TeamContent({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const query = first(params.q).trim().slice(0, 100);
  const page = Math.max(1, Number.parseInt(first(params.page), 10) || 1);

  const session = await auth();
  const token = session?.accessToken;

  if (!token) {
    return (
      <div className="text-center">
        <ErrorState message="Sesi tidak valid atau telah berakhir. Silakan masuk kembali." />
        <RetryButton />
      </div>
    );
  }

  // Daftar anggota OPD tidak lagi digambar sebagai tabel (kelola pemeriksa
  // cukup lewat daftar pegawai SIMAS). Panggilan ini tinggal gerbang akses:
  // mendeteksi 403 "bukan admin OPD" dan akun yang belum tertaut perangkat
  // daerah sebelum bagian lain dimuat.
  let res;
  try {
    res = await fetchOpdMembers(token);
  } catch (error) {
    // 403 berarti akun ini bukan admin OPD. Dijelaskan apa adanya —
    // menyembunyikannya sebagai galat umum membuat petugas mengira panelnya
    // rusak, padahal halaman ini memang bukan untuknya.
    const message = error instanceof Error ? error.message : '';
    const forbidden = message.includes('403') || /akses|izin/i.test(message);

    if (forbidden) {
      return <EmptyState icon={ShieldAlert} title="Halaman ini untuk admin perangkat daerah" description="Akun Anda belum diberi izin mengelola pemeriksa. Hubungi admin Nawasara bila ini seharusnya menjadi tugas Anda." />;
    }

    return (
      <div className="text-center">
        <ErrorState message={message || 'Gagal memuat daftar pegawai dari server.'} />
        <RetryButton />
      </div>
    );
  }

  if (res.reason === 'not_linked_to_opd') {
    return <EmptyState icon={ShieldAlert} title="Akun Anda belum tertaut perangkat daerah" description="Daftar pegawai disaring menurut OPD Anda, dan akun ini belum terhubung ke satu pun. Hubungi admin Registry untuk menautkannya." />;
  }

  // Daftar pegawai SIMAS — satu-satunya isi halaman ini. `/me` memberi NIP
  // pemanggil supaya barisnya sendiri tidak bisa ditetapkan/dicabut.
  const [me, employees] = await Promise.all([
    fetchMe(token),
    fetchOpdEmployees(token, { q: query, page }).catch((): OpdEmployeeResult | null => null),
  ]);

  const directorySection = employees && employees.reason !== 'not_linked_to_opd' && (
    <OpdEmployeeDirectory result={employees} query={query} token={token} currentNip={me?.nip ?? null} />
  );

  return <>{directorySection}</>;
}

export default function TeamPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    // Jarak halaman sama dengan Laporan Masuk — layout panel tidak
    // menambahkannya sendiri, jadi tanpa ini konten menempel ke sidebar.
    <div className="px-8 py-6">
      <Suspense fallback={<TableLoadingState />}>
        <TeamContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
