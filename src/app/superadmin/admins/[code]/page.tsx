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
    <Button asChild variant="ghost" className="mb-3 min-h-11">
      <Link href="/superadmin/admins">
        <ArrowLeft />
        Kembali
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
      {back}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold">{name}</h1>
        <AddAdminDialog code={code} pdName={name} />
      </div>
      <AdminTable code={code} admins={admins} />
    </>
  );
}