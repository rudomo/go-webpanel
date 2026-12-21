import { SpecialShell } from "@/components/special/special-shell";

export default function ExecutiveLayout({ children }: { children: React.ReactNode }) {
  return <SpecialShell area="executive">{children}</SpecialShell>;
}