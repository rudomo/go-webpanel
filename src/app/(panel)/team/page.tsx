import { Suspense } from "react";
import { Users, ShieldAlert } from "lucide-react";
import { auth } from "@/lib/auth";
import { fetchOpdMembers, fetchMemberRequests, fetchOpdEmployees, type MemberRequestResult, type OpdEmployeeResult } from "@/features/team/api";
import { OpdEmployeeDirectory } from "@/features/team/components/opd-employee-directory";
import { MemberRequestSection } from "@/features/team/components/member-request-section";
import { MemberTable } from "@/features/team/components/member-table";
import { ErrorState } from "@/components/error-state";
import { EmptyState } from "@/components/empty-state";
import { RetryButton } from "@/components/retry-button";
import { TableLoadingState } from "@/components/loading-state";
import { PageHeader } from "@/components/page-header";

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
 * ⚠️ **TIDAK menautkan pegawai ke OPD.** Itu tetap milik admin Registry. Bila
 * admin OPD dapat menarik siapa pun ke dalam OPD-nya, ia dapat menarik pegawai
 * OPD lain — dan bersamanya seluruh laporan yang terlihat olehnya.
 */
type SearchParams = { q?: string | string[]; page?: string | string[]; propose?: string | string[]; role?: string | string[] };

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

async function TeamContent({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const params = await searchParams;
  const query = first(params.q).trim().slice(0, 100);
  const page = Math.max(1, Number.parseInt(first(params.page), 10) || 1);
  // Hanya NIP 18 digit yang diteruskan ke formulir; nilai lain diabaikan.
  const proposeNip = /^\d{18}$/.test(first(params.propose)) ? first(params.propose) : "";
  const proposeRole = first(params.role);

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

  let res;
  try {
    res = await fetchOpdMembers(token);
  } catch (error) {
    // 403 berarti akun ini bukan admin OPD. Dijelaskan apa adanya —
    // menyembunyikannya sebagai galat umum membuat petugas mengira panelnya
    // rusak, padahal halaman ini memang bukan untuknya.
    const message = error instanceof Error ? error.message : "";
    const forbidden = message.includes("403") || /akses|izin/i.test(message);

    if (forbidden) {
      return (
        <EmptyState
          icon={ShieldAlert}
          title="Halaman ini untuk admin perangkat daerah"
          description="Akun Anda belum diberi izin mengelola pemeriksa. Hubungi admin Nawasara bila ini seharusnya menjadi tugas Anda."
        />
      );
    }

    return (
      <div className="text-center">
        <ErrorState
          message={message || "Gagal memuat daftar pegawai dari server."}
        />
        <RetryButton />
      </div>
    );
  }

  if (res.reason === "not_linked_to_opd") {
    return (
      <EmptyState
        icon={ShieldAlert}
        title="Akun Anda belum tertaut perangkat daerah"
        description="Daftar pegawai disaring menurut OPD Anda, dan akun ini belum terhubung ke satu pun. Hubungi admin Registry untuk menautkannya."
      />
    );
  }

  // Pengajuan petugas baru dan daftar pegawai SIMAS. Kegagalan memuat salah
  // satunya tidak boleh menutup daftar pemeriksa di atasnya: bagian itu cukup
  // tidak ditampilkan.
  const [requests, employees] = await Promise.all([
    fetchMemberRequests(token).catch((): MemberRequestResult | null => null),
    fetchOpdEmployees(token, { q: query, page }).catch((): OpdEmployeeResult | null => null),
  ]);

  const canPropose = !!requests && Object.keys(requests.roles).length > 0;

  const directorySection = employees && employees.reason !== "not_linked_to_opd" && (
    <OpdEmployeeDirectory result={employees} query={query} canPropose={canPropose} />
  );

  // key: tombol "Ajukan" berpindah lewat navigasi sisi klien, jadi formulir
  // dipasang ulang supaya NIP dan peran yang baru benar-benar terisi.
  const requestSection = requests && canPropose && (
    <MemberRequestSection
      key={`${proposeNip}:${proposeRole}`}
      token={token}
      requests={requests.data}
      roles={requests.roles}
      initialNip={proposeNip}
      initialRole={proposeRole}
    />
  );

  // OPD tanpa pegawai: justru saat inilah pengajuan paling dibutuhkan, jadi
  // formulirnya tetap tampil di bawah keterangan kosong.
  if (res.data.length === 0) {
    return (
      <>
        <EmptyState
          icon={Users}
          title="Belum ada pegawai di perangkat daerah ini"
          description="Ajukan pegawai di bawah ini. Setelah disetujui admin Registry, mereka muncul di daftar ini."
        />
        {directorySection}
        {requestSection}
      </>
    );
  }

  return (
    <>
      <p className="mb-4 text-sm text-muted-foreground">
        Pemeriksa dapat menyetujui atau menolak laporan yang sudah ditangani.
        Setiap perangkat daerah sebaiknya punya lebih dari satu, agar
        penyerahan tidak menggantung saat seseorang berhalangan.
      </p>

      <MemberTable members={res.data} token={token} />

      {directorySection}
      {requestSection}
    </>
  );
}

export default function TeamPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  return (
    // Jarak halaman sama dengan Laporan Masuk — layout panel tidak
    // menambahkannya sendiri, jadi tanpa ini konten menempel ke sidebar.
    <div className="px-8 py-6">
      <PageHeader
        title="Kelola Pemeriksa"
        subtitle="Tetapkan siapa yang boleh memverifikasi laporan di perangkat daerah Anda"
      />
      <Suspense fallback={<TableLoadingState />}>
        <TeamContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
