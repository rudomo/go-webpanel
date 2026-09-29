"use client";

import { useState } from "react";
import { toast } from "sonner";
import {
  Bell,
  Check,
  CalendarIcon,
  ChevronRight,
  CircleHelp,
  Download,
  MoreHorizontal,
  Pencil,
  Trash2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Skeleton } from "@/components/ui/skeleton";
import { Avatar, AvatarBadge, AvatarGroup, AvatarGroupCount, AvatarFallback } from "@/components/ui/avatar";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { format } from "date-fns";
import { id } from "date-fns/locale";

function SectionShell({ title, desc, children }: { title: string; desc?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="text-lg font-bold text-foreground">{title}</h2>
        {desc && <p className="mt-0.5 text-sm text-muted-foreground">{desc}</p>}
      </div>
      {children}
    </section>
  );
}

function DemoCard({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-3 rounded-2xl border bg-card p-4 shadow-xs">
      <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">{label}</p>
      {children}
    </div>
  );
}

export function InteractiveComponents() {
  const [status, setStatus] = useState("in_progress");
  const [date, setDate] = useState<Date | undefined>(undefined);

  return (
    <div className="space-y-12">
      {/* ——— DIALOG ——— */}
      <SectionShell title="Dialog" desc="Modal kontekstual untuk aksi fokus — menambah catatan penanganan.">
        <div className="flex flex-wrap gap-3">
          <Dialog>
            <DialogTrigger asChild>
              <Button size="xl">Buka Dialog</Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Tambah Catatan Penanganan</DialogTitle>
                <DialogDescription>
                  Tulis tanggapan resmi sebelum menyerahkan ke Kabid.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="demo-dialog-tanggal">Tanggal Penanganan</Label>
                  <Input id="demo-dialog-tanggal" type="date" defaultValue="2026-09-24" />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="demo-dialog-catatan">Catatan</Label>
                  <Textarea
                    id="demo-dialog-catatan"
                    placeholder="Ringkasan tindakan yang sudah dilakukan…"
                    rows={3}
                  />
                </div>
              </div>
              <DialogFooter showCloseButton>
                <Button onClick={() => toast.success("Catatan disimpan")}>Simpan</Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>
      </SectionShell>

      {/* ——— ALERT DIALOG ——— */}
      <SectionShell title="Alert Dialog" desc="Konfirmasi aksi berisiko — menolak laporan.">
        <div className="flex flex-wrap gap-3">
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button size="xl" variant="destructive">
                Tolak Laporan
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
              <AlertDialogHeader>
                <AlertDialogTitle>Yakin menolak LB-2026-09-0127?</AlertDialogTitle>
                <AlertDialogDescription>
                  Laporan baru dapat dibuka kembali bila dibatalkan. Tindakan ini
                  tercatat di linimasa.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Batal</AlertDialogCancel>
                <AlertDialogAction
                  variant="destructive"
                  onClick={() => toast.error("Laporan ditolak")}
                >
                  Tolak
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </SectionShell>

      {/* ——— SHEET ——— */}
      <SectionShell title="Sheet" desc="Panel samping — ringkasan laporan untuk dilihat tanpa pindah halaman.">
        <div className="flex flex-wrap gap-3">
          <Sheet>
            <SheetTrigger asChild>
              <Button size="xl" variant="outline">
                Buka Ringkasan
              </Button>
            </SheetTrigger>
            <SheetContent>
              <SheetHeader>
                <SheetTitle>LB-2026-09-0127</SheetTitle>
                <SheetDescription>Drainase tersumbat di depan SMPN 1</SheetDescription>
              </SheetHeader>
              <div className="space-y-4">
                <Badge variant="outline" className="gap-1.5 border-amber-200 bg-amber-50/80 font-medium text-amber-700 dark:border-amber-700/50 dark:bg-amber-950/35 dark:text-amber-300">
                  Sedang Ditangani
                </Badge>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Petugas sudah menyiapkan jadwal pengerukan. Bukti foto akan
                  diunggah setelah pekerjaan rampung.
                </p>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </SectionShell>

      {/* ——— SELECT ——— */}
      <SectionShell title="Select" desc="Dropdown untuk nilai pilihan — filter status laporan.">
        <DemoCard label="Filter Status">
          <Select value={status} onValueChange={setStatus}>
            <SelectTrigger className="w-56" aria-label="Pilih status laporan">
              <SelectValue placeholder="Pilih status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="dispatched">Diteruskan ke OPD</SelectItem>
              <SelectItem value="in_progress">Sedang Ditangani</SelectItem>
              <SelectItem value="awaiting_verification">Menunggu Pemeriksaan</SelectItem>
              <SelectItem value="resolved">Selesai</SelectItem>
              <SelectItem value="rejected">Belum Dapat Diproses</SelectItem>
            </SelectContent>
          </Select>
          <p className="text-xs text-muted-foreground">Terpilih: {status}</p>
        </DemoCard>
      </SectionShell>

      {/* ——— CALENDAR ——— */}
      <SectionShell title="Calendar" desc="Pemilih tanggal dengan navigasi bulan dan tombol hari ini.">
        <DemoCard label="Tanggal">
          <Calendar
            mode="single"
            selected={date}
            onSelect={setDate}
            locale={id}
            className="rounded-md border"
          />
          {date && (
            <p className="text-sm text-muted-foreground">
              Dipilih:{" "}
              <span className="font-semibold text-foreground">
                {format(date, "d MMMM yyyy", { locale: id })}
              </span>
            </p>
          )}
        </DemoCard>
      </SectionShell>

      {/* ——— DATE PICKER ——— */}
      <SectionShell title="Date Picker" desc="Calendar di dalam Popover — hemat ruang di formulir.">
        <DemoCard label="Tanggal Penyerahan">
          <Popover>
            <PopoverTrigger asChild>
              <Button
                size="xl"
                variant="outline"
                aria-label="Pilih tanggal penyerahan"
                className="w-64 justify-start gap-2 text-left font-normal"
              >
                <CalendarIcon className="size-4 text-muted-foreground" aria-hidden="true" />
                {date ? (
                  format(date, "d MMMM yyyy", { locale: id })
                ) : (
                  <span className="text-muted-foreground">Pilih tanggal</span>
                )}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={date}
                onSelect={setDate}
                locale={id}
              />
            </PopoverContent>
          </Popover>
        </DemoCard>
      </SectionShell>

      {/* ——— DROPDOWN MENU ——— */}
      <SectionShell title="Dropdown Menu" desc="Menu aksi kontekstual pada satu baris laporan.">
        <DemoCard label="Aksi Laporan">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button size="xl" variant="outline">
                <MoreHorizontal className="size-4" aria-hidden="true" />
                Menu Aksi
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-52">
              <DropdownMenuLabel>LB-2026-09-0127</DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem onSelect={() => toast.info("Membuka detail…")}>
                <Pencil className="size-4" aria-hidden="true" /> Lihat Detail
              </DropdownMenuItem>
              <DropdownMenuItem onSelect={() => toast.info("Mengunduh lampiran…")}>
                <Download className="size-4" aria-hidden="true" /> Unduh Lampiran
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem variant="destructive" onSelect={() => toast.error("Penugasan dihapus")}>
                <Trash2 className="size-4" aria-hidden="true" /> Hapus
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </DemoCard>
      </SectionShell>

      {/* ——— TOAST (SONNER) ——— */}
      <SectionShell title="Toast (Sonner)" desc="Notifikasi nonblokir — umpan balik aksi yang sudah selesai.">
        <div className="flex flex-wrap gap-3">
          <Button size="xl" variant="outline" onClick={() => toast("Laporan diterima")}>
            Default
          </Button>
          <Button size="xl" variant="outline" onClick={() => toast.success("Tanggapan terkirim ke Kabid")}>
            Sukses
          </Button>
          <Button size="xl" variant="outline" onClick={() => toast.error("Gagal terhubung ke server")}>
            Galat
          </Button>
          <Button size="xl" variant="outline" onClick={() => toast.warning("SLA 14 hari hampir habis")}>
            Peringatan
          </Button>
        </div>
      </SectionShell>

      {/* ——— TOOLTIP ——— */}
      <SectionShell title="Tooltip" desc="Penjelasan singkat saat kursor diarahkan — ikon tanpa teks wajib punya.">
        <div className="flex flex-wrap items-center gap-3">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="icon-xl" variant="outline" aria-label="Notifikasi">
                  <Bell className="size-5" aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>17 laporan menunggu Anda</TooltipContent>
            </Tooltip>
          </TooltipProvider>
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button size="icon-xl" variant="outline" aria-label="Bantuan">
                  <CircleHelp className="size-5" aria-hidden="true" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Pelajari alur penanganan</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </SectionShell>

      {/* ——— AVATAR ——— */}
      <SectionShell title="Avatar" desc="Identitas orang — dipakai di header dan sidebar.">
        <div className="flex flex-wrap items-end gap-6">
          <div className="flex flex-col items-center gap-2">
            <Avatar size="sm">
              <AvatarFallback>OP</AvatarFallback>
            </Avatar>
            <span className="text-[11px] text-muted-foreground">sm</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Avatar>
              <AvatarFallback>OP</AvatarFallback>
              <AvatarBadge />
            </Avatar>
            <span className="text-[11px] text-muted-foreground">default</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <Avatar size="lg">
              <AvatarFallback>KD</AvatarFallback>
            </Avatar>
            <span className="text-[11px] text-muted-foreground">lg</span>
          </div>
          <div className="flex flex-col items-center gap-2">
            <AvatarGroup>
              <Avatar size="lg"><AvatarFallback>OP</AvatarFallback></Avatar>
              <Avatar size="lg"><AvatarFallback>KD</AvatarFallback></Avatar>
              <AvatarGroupCount aria-label="Dan 2 lainnya">+2</AvatarGroupCount>
            </AvatarGroup>
            <span className="text-[11px] text-muted-foreground">group</span>
          </div>
        </div>
      </SectionShell>

      {/* ——— SKELETON ——— */}
      <SectionShell title="Skeleton" desc="Kerangka saat data sedang dimuat — memuat, kosong, gagal, berhasil.">
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="rounded-2xl border bg-card p-4 shadow-xs">
              <Skeleton className="size-9 rounded-lg" />
              <Skeleton className="mt-3 h-6 w-16" />
              <Skeleton className="mt-2 h-3 w-24" />
            </div>
          ))}
        </div>
      </SectionShell>

      {/* ——— BREADCRUMB ——— */}
      <SectionShell title="Breadcrumb" desc="Lokasi halaman saat ini — hierarki navigasi.">
        <DemoCard label="Navigasi">
          <Breadcrumb>
            <BreadcrumbList>
              <BreadcrumbItem>
                <BreadcrumbLink href="/">Panel OPD</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator />
              <BreadcrumbItem>
                <BreadcrumbLink href="/reports">Laporan</BreadcrumbLink>
              </BreadcrumbItem>
              <BreadcrumbSeparator>
                <ChevronRight className="size-3.5" aria-hidden="true" />
              </BreadcrumbSeparator>
              <BreadcrumbItem>
                <BreadcrumbPage>LB-2026-09-0127</BreadcrumbPage>
              </BreadcrumbItem>
            </BreadcrumbList>
          </Breadcrumb>
        </DemoCard>
      </SectionShell>

      {/* ——— BADGE + CHECK combo (tampilkan hasil interaksi) ——— */}
      <SectionShell title="Perpaduan" desc="Komponen bekerja bersama — contoh ringkas hasil pilihan.">
        <DemoCard label="Hasil">
          <div className="flex items-center gap-3">
            <Badge
              variant="outline"
              className="gap-1.5 border-teal-200 bg-teal-50/80 font-medium text-teal-700 dark:border-teal-700/50 dark:bg-teal-950/35 dark:text-teal-300"
            >
              <Check className="size-3.5" aria-hidden="true" />
              Tanggapan terkirim
            </Badge>
            <span className="text-xs text-muted-foreground">
              Status dipilih: <span className="font-semibold">{status}</span>
            </span>
          </div>
        </DemoCard>
      </SectionShell>
    </div>
  );
}