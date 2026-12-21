import { SpecialShell } from "@/components/special/special-shell";

export default function SuperadminLayout({ children }: { children: React.ReactNode }) {
  return <SpecialShell area="superadmin">{children}</SpecialShell>;
}