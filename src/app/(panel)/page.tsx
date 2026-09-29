import { redirect } from "next/navigation";

// Route akar panel diarahkan ke dashboard — daftar laporan pindah ke /reports.
// Proxy juga menjaga halaman ini hanya terbuka setelah login.
export default function PanelHomePage() {
  redirect("/dashboard");
}