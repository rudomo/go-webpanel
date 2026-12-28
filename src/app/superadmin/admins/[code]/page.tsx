import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AddAdminDialog } from "@/features/superadmin/components/add-admin-dialog";
import { AdminTable } from "@/features/superadmin/components/admin-table";
import { getEmployee, getOpd } from "@/lib/nawasara-admin";

export default async function PdDetailPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const result = await getOpd(code);

  const back = (
    <Button asChild variant="outline" size="icon" className="size-11 rounded-xl bg-card md:size-9">
      <Link href="/superadmin/admins" aria-label="Kembali ke Data Admin Perangkat Daerah">
        <ArrowLeft />
      </Link>
    </Button>
  );

  if (!result.ok) {
    return (
      <>
        {back}
        <p role="alert" className="text-destructive">{result.message}</p>
      </>
    );
  }

  const name = result.data.name.trim();
  // Data admin hanya berisi NIP dan nama, jadi unit dan jabatan diambil per orang.
  const admins = await Promise.all(
    result.data.admins.map(async (admin) => {
      const detail = await getEmployee(code, admin.nip);
      return detail.ok
        ? { ...admin, unit: detail.data.unit ?? undefined, jabatan: detail.data.jabatan ?? undefined }
        : admin;
    }),
  );

  return (
    <>
      <div className="mb-5 flex items-center gap-3">
        {back}
        <h1 className="text-2xl font-bold">{name}</h1>
      </div>
      <AdminTable code={code} admins={admins} action={<AddAdminDialog code={code} pdName={name} />} />
    </>
  );
}
