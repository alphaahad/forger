import type { Metadata, Viewport } from "next";
import { Press_Start_2P, Space_Mono } from "next/font/google";
import "./globals.css";

const pressStart2P = Press_Start_2P({
  weight: "400",
  subsets: ["latin"],
  variable: "--font-press-start-2p",
  display: "swap",
});

const spaceMono = Space_Mono({
  weight: ["400", "700"],
  subsets: ["latin"],
  variable: "--font-space-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "FORGER — 16-Bit Museum Heist Daily Game",
  description:
    "Memorize the masterpiece. Forge the missing piece in 30s. Fool the AI critic.",
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "FORGER",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#0A221B",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${pressStart2P.variable} ${spaceMono.variable}`}
    >
      <body className="font-mono antialiased bg-gallery text-cream overflow-hidden">
        {children}
      </body>
    </html>
  );
}
