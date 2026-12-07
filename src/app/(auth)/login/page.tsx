import { cookies } from "next/headers";
import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";
import {
  DENIED_DIAGNOSTIC_COOKIE,
  DENIED_IDENTITY_COOKIE,
  decodeDeniedDiagnostic,
  decodeDeniedIdentity,
} from "@/lib/go-denied-identity";

export default async function LoginPage() {
  // Identitas/diagnostik penolakan dibaca di server dari cookie httpOnly.
  // Token SSO tidak pernah dikirim ke peramban, begitu pula isi respons /me.
  const cookieStore = await cookies();
  const deniedIdentity = decodeDeniedIdentity(
    cookieStore.get(DENIED_IDENTITY_COOKIE)?.value,
  );
  const deniedDiagnostic = decodeDeniedDiagnostic(
    cookieStore.get(DENIED_DIAGNOSTIC_COOKIE)?.value,
  );
  // Untuk diagnosa konfigurasi akses di production (nilai non-rahasia).
  const allowedRoles = process.env.GO_ALLOWED_ROLES ?? "";
  const allowedJabatan = process.env.GO_ALLOWED_JABATAN ?? "";

  return (
    <Suspense>
      <LoginForm
        deniedIdentity={deniedIdentity}
        deniedDiagnostic={deniedDiagnostic}
        allowedRoles={allowedRoles}
        allowedJabatan={allowedJabatan}
      />
    </Suspense>
  );
}
