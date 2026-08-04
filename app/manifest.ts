import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "NutriWallet - Smart Nutrition Budgeting",
    short_name: "NutriWallet",
    description: "Smart nutrition budget operating system for tracking meals, macros, and daily goals.",
    start_url: "/dashboard",
    display: "standalone",
    orientation: "portrait",
    background_color: "#07070b",
    theme_color: "#7c5cff",
    scope: "/",
    categories: ["health", "fitness", "lifestyle", "productivity"],
    icons: [
      {
        src: "/icon-192.png",
        sizes: "192x192",
        type: "image/png",
      },
      {
        src: "/icon-512.png",
        sizes: "512x512",
        type: "image/png",
      },
      {
        src: "/maskable-icon-512.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
      {
        src: "/icon.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
