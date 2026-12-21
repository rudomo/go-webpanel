import { PdTable } from "@/features/superadmin/components/pd-table";
import { listOpds } from "@/lib/nawasara-admin";

export default async function AdminsPage() {
  const result = await listOpds();

  return (
    <>
      <h1 className="mb-4 text-2xl font-semibold">Data Admin Perangkat Daerah</h1>
      {result.ok ? (
        <PdTable opds={result.data} />
      ) : (
        <p role="alert" className="text-destructive">{result.message}</p>
      )}
    </>
  );
}