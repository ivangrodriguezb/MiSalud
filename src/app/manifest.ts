import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Mi Salud",
    short_name: "Mi Salud",
    description: "Organiza citas, medicamentos y mediciones de salud.",
    start_url: "/app",
    display: "standalone",
    background_color: "#f5f8ee",
    theme_color: "#19351f",
    icons: [
      { src: "/icons/192", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/512", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
