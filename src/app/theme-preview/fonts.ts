import { Lexend, Source_Sans_3 } from "next/font/google";

// Sumber font tunggal untuk area pratinjau tema — dipakai bersama oleh halaman
// /theme-preview dan /theme-preview/dashboard agar @font-face hanya dibuat sekali.
export const lexend = Lexend({
  variable: "--font-lexend",
  subsets: ["latin"],
});

export const sourceSans = Source_Sans_3({
  variable: "--font-source-sans",
  subsets: ["latin"],
});