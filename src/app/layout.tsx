import type { Metadata, Viewport } from "next";
import { VersionFooter } from "@/components/version-footer";
import "./globals.css";

export const metadata: Metadata = {
  title: "Vetra — Virtual Try-On Commerce",
  description:
    "Multi-tenant B2B2C SaaS platform for Scan -> Try On -> Order -> Deliver commerce.",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#111110",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-stone-canvas text-obsidian antialiased">
        <div className="flex-1">{children}</div>
        <VersionFooter />
      </body>
    </html>
  );
}
