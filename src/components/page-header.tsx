// Judul halaman di dalam konten — pengganti topbar yang dihapus. Dipakai
// tiap halaman panel sebagai penanda lokasi yang jelas bagi petugas.
type PageHeaderProps = {
  title: string;
  subtitle?: string;
};

export function PageHeader({ title, subtitle }: PageHeaderProps) {
  return (
    <header className="mb-6">
      <h1 className="text-2xl font-bold tracking-tight text-foreground">{title}</h1>
      {subtitle ? <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">{subtitle}</p> : null}
    </header>
  );
}