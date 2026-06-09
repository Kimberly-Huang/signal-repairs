import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Signal.repairs — Supply Chain Black Swan Early Warning",
  description:
    "Proactive AI-powered software supply chain risk detection and auto-repair system. Catch DMCA takedowns, maintainer burnout, AI poisoning, and source map leaks before they kill your deployment.",
  keywords: ["supply chain security", "DMCA", "npm", "PyPI", "AI safety", "dependency scanner"],
  icons: { icon: "/icon.svg" },
  openGraph: {
    title: "Signal.repairs",
    description: "AI-powered supply chain black swan early warning & auto-repair",
    type: "website",
    images: [{ url: "/logo.svg", width: 400, height: 400 }],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
      </head>
      <body className="bg-background text-foreground antialiased">
        <div className="scanline" />
        {children}
      </body>
    </html>
  );
}
