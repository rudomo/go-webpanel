import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth";

async function logout() {
  "use server";
  await signOut({ redirectTo: "/login" });
}

// Halaman sementara untuk menguji pengalihan login.
export default function SuperadminPage() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-4 p-6">
      <h1 className="text-2xl font-semibold">Halaman Superadmin</h1>
      <form action={logout}>
        <Button type="submit" className="min-h-11">
          Keluar
        </Button>
      </form>
    </main>
  );
}