import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    // Mantiene la identidad derivada de la URL de inicio anterior.
    id: "/",
    name: "SignaJob",
    short_name: "SignaJob",
    description:
      "Partes de trabajo, albaranes con firma del cliente y registro de jornada para pequeñas empresas de reforma, instalaciones y mantenimiento.",
    start_url: "/panel",
    scope: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#002c69",
    lang: "es",
    dir: "ltr",
    categories: ["business", "productivity"],
    icons: [
      {
        src: "/icons/icon-192.png",
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
