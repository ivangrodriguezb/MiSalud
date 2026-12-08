import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PrefsProvider } from "@/lib/prefs";

export const metadata: Metadata = {
  title: "Mi Salud",
  description: "Citas, medicamentos y mediciones de salud en un solo lugar.",
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#19351f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-texto="normal" data-contraste="normal" data-movimiento="normal">
      <body><PrefsProvider>{children}</PrefsProvider></body>
    </html>
  );
}
