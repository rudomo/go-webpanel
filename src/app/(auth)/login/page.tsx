import { cookies } from "next/headers";
import { Suspense } from "react";
import { LoginForm } from "@/components/login-form";
import {
  DENIED_IDENTITY_COOKIE,
  decodeDeniedIdentity,
} from "@/lib/go-denied-identity";

export default async function LoginPage() {
  // Identitas penolakan dibaca di server dari cookie httpOnly. Token SSO
  // tidak pernah dikirim ke peramban, begitu pula isi respons /me.
  const cookieStore = await cookies();
  const deniedIdentity = decodeDeniedIdentity(
    cookieStore.get(DENIED_IDENTITY_COOKIE)?.value,
  );

  return (
    <Suspense>
      <LoginForm deniedIdentity={deniedIdentity} />
    </Suspense>
  );
}
