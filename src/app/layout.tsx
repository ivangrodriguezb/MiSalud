import type { Metadata, Viewport } from "next";
import "./globals.css";
import { PrefsProvider } from "@/lib/prefs";
import { PerfilActivoProvider } from "@/lib/active-profile";
import { PwaUpdater } from "@/components/PwaUpdater";

export const metadata: Metadata = {
  title: { default: "Mi Salud | Organiza tu salud", template: "%s | Mi Salud" },
  description: "Organiza citas, medicamentos y mediciones de salud en un solo lugar.",
  applicationName: "Mi Salud",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: "/icons/192",
    apple: [{ url: "/icons/192", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Mi Salud" },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#19351f" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="es" data-texto="normal" data-contraste="normal" data-movimiento="normal">
      <body><PrefsProvider><PerfilActivoProvider><PwaUpdater />{children}</PerfilActivoProvider></PrefsProvider></body>
    </html>
  );
}
