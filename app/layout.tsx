import type { Metadata, Viewport } from "next";
import "@fontsource/mukta/latin-400.css";
import "@fontsource/mukta/latin-500.css";
import "@fontsource/mukta/latin-600.css";
import "@fontsource-variable/baloo-2/index.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "Nudgie",
  description: "Tells you what to do right now.",
  appleWebApp: { capable: true, title: "Nudgie" },
};

export const viewport: Viewport = {
  themeColor: "#f3f5fb",
  viewportFit: "cover",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
