import type { Metadata } from "next";
import { Instrument_Serif, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const displaySerif = Instrument_Serif({
  variable: "--font-display",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
});

const uiSans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
});

const telemetryMono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});

export const metadata: Metadata = {
  title: "LinkPulse — Precision URL Shortener & Click Telemetry",
  description:
    "Editorial-grade URL shortener with custom aliases, link expiration, downloadable QR codes, and real-time click telemetry built on Next.js and Neon Postgres.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${displaySerif.variable} ${uiSans.variable} ${telemetryMono.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F6F4EE] text-[#141413] font-sans selection:bg-[#D9441E]/15 selection:text-[#141413] flex flex-col">
        {children}
      </body>
    </html>
  );
}
