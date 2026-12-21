import type { Metadata } from "next";
import { SpecialShell } from "@/components/special/special-shell";

export const metadata: Metadata = { title: "LAPOR BUNDA – Dashboard" };

export default function SuperadminLayout({ children }: { children: React.ReactNode }) {
  return <SpecialShell area="superadmin">{children}</SpecialShell>;
}