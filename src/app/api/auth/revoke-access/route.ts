import { signOut } from "@/lib/auth";

// Dipanggil proxy saat pengecekan ulang /me menolak peran/jabatan pemanggil.
// signOut hanya membatalkan cookie sesi NextAuth — sesi SSO Keycloak sengaja
// dibiarkan agar pengguna bisa mencoba lagi tanpa logout dari aplikasi lain.
export async function GET() {
  await signOut({ redirectTo: "/login?error=AccessDenied" });
}
