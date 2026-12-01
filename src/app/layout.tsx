import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LinkPulse — URL Shortener & Real-Time Click Analytics",
  description:
    "Fast URL shortener with custom aliases, expiration controls, downloadable QR codes, and real-time click telemetry. Built by Wojciech Kozłowski.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} dark h-full antialiased`}
    >
      <body className="min-h-full bg-[#0D0F12] text-[#F3F5F8] font-sans selection:bg-[#10B981]/25 selection:text-white flex flex-col">
        {children}
      </body>
    </html>
  );
}
