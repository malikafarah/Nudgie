import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Nudgie",
    short_name: "Nudgie",
    description: "Tells you what to do right now.",
    start_url: "/",
    display: "standalone",
    background_color: "#f3f5fb",
    theme_color: "#f3f5fb",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
  };
}
