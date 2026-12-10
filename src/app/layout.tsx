import type { Metadata, Viewport } from "next";
import { headers } from "next/headers";
import { Analytics } from "@vercel/analytics/next";
import "./globals.css";
import { PrefsProvider } from "@/lib/prefs";
import { PerfilActivoProvider } from "@/lib/active-profile";
import { PwaUpdater } from "@/components/PwaUpdater";
import { ContadorVisitas } from "@/components/ContadorVisitas";

export const metadata: Metadata = {
  title: { default: "Mi Salud | Organiza tu salud", template: "%s | Mi Salud" },
  description: "Organiza citas, medicamentos y mediciones de salud en un solo lugar.",
  applicationName: "Mi Salud",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [{ url: "/icon.svg", type: "image/svg+xml" }, { url: "/icons/192", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/192", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: { capable: true, statusBarStyle: "default", title: "Mi Salud" },
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "https://misalud-app-tan.vercel.app"),
  openGraph: {
    title: "Mi Salud · Tu salud, más cerca y en orden",
    description: "Organiza citas, medicamentos, mediciones e historial tuyo y de tu familia en un solo lugar. Pensada para adultos mayores y cuidadores.",
    locale: "es_CO",
    type: "website",
    images: [{ url: "/icons/512", width: 512, height: 512, alt: "Mi Salud" }],
  },
};
export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#19351f" };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  // Leer el código único obliga a armar cada página al momento, para que Next.js lo ponga en sus scripts.
  await headers();
  return (
    <html lang="es" data-texto="normal" data-contraste="normal" data-movimiento="normal">
      <body><PrefsProvider><PerfilActivoProvider><PwaUpdater /><ContadorVisitas />{children}</PerfilActivoProvider></PrefsProvider><Analytics /></body>
    </html>
  );
}
