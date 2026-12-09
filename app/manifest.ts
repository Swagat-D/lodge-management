import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Lodge Manager",
    short_name: "Lodge",
    description: "Rooms, guests and occupancy at a glance.",
    id: "/",
    start_url: "/dashboard?source=pwa",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: "#ffffff",
    theme_color: "#ffffff",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      {
        src: "/icons/icon-maskable-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    shortcuts: [
      {
        name: "Check in guest",
        url: "/dashboard?status=AVAILABLE&source=pwa",
        icons: [{ src: "/icons/icon-192.png", sizes: "192x192" }],
      },
      { name: "Reports", url: "/reports?source=pwa" },
    ],
  };
}
