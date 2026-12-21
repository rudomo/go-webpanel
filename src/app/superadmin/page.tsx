import Link from "next/link";
import { Mail, Phone, Users } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { KpiCards } from "@/features/superadmin/components/kpi-cards";

export default function SuperadminPage() {
  return (
    <>
      <div className="mb-6 grid gap-4 lg:grid-cols-12">
        <section className="relative overflow-hidden rounded-[20px] bg-brand-active p-6 text-white sm:p-8 lg:col-span-8 dark:bg-brand-dark">
          <div aria-hidden className="absolute -top-15 -right-15 size-65 rounded-full border-[44px] border-white/15" />
          <div className="relative">
            <h1 className="mb-3 max-w-[24ch] text-[clamp(1.6rem,3vw,2.2rem)] font-bold leading-tight">Selamat datang, Superadmin.</h1>
            <p className="mb-6 max-w-[52ch] text-red-100">
              Kelola penugasan Admin Perangkat Daerah untuk mendukung operasional LAPOR BUNDA di lingkungan Pemerintah Kabupaten Ponorogo.
            </p>
            <Button asChild className="min-h-11 rounded-xl bg-white px-5 font-semibold text-brand-dark hover:bg-red-50 md:min-h-10">
              <Link href="/superadmin/admins">
                <Users />
                Kelola Admin PD
              </Link>
            </Button>
          </div>
        </section>

        <Card className="gap-3 rounded-2xl border border-t-4 border-t-brand-accent p-6 shadow-none ring-0 lg:col-span-4">
          <h3 className="font-bold">Butuh bantuan?</h3>
          <p className="text-sm text-muted-foreground">
            Tim teknis siap membantu jika terjadi kendala pengelolaan admin Perangkat Daerah.
          </p>
          <p className="flex items-center gap-2 text-sm"><Phone className="size-4 text-muted-foreground" />0352-3592999</p>
          <p className="flex items-center gap-2 text-sm"><Mail className="size-4 text-muted-foreground" />aptika@ponorogo.go.id</p>
          {/* Tautan panduan belum tersedia. */}
          <Button asChild variant="outline" className="min-h-11 self-start rounded-lg hover:border-brand-active hover:text-brand-active md:min-h-9">
            <a href="#">Buka panduan</a>
          </Button>
        </Card>
      </div>
      <KpiCards />
    </>
  );
}