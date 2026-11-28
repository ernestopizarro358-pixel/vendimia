import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Vendimia — registro de cosecha",
    short_name: "Vendimia",
    description: "Registra cosecha, pérdidas y entregas de uva con tu voz.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf6ef",
    theme_color: "#731a42",
    lang: "es",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
