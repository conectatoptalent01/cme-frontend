import type { MetadataRoute } from "next";

/** Manifiesto de la app instalable (PWA): nombre, íconos y colores al instalar en el celular. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "CME · Conéctame",
    short_name: "CME",
    description: "Una plataforma para conectarte: refiere talento y encuentra oportunidades.",
    id: "/",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#152048",
    lang: "es",
    categories: ["business", "productivity"],
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
