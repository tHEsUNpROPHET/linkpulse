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
  metadataBase: new URL("https://lnkp.vercel.app"),
  title: "LinkPulse — URL Shortener & Real-Time Click Analytics",
  description:
    "Fast URL shortener with custom aliases, expiration controls, downloadable QR codes, and real-time click telemetry. Built by Wojciech Kozłowski.",
  openGraph: {
    title: "LinkPulse — URL Shortener & Real-Time Click Analytics",
    description:
      "Custom short URLs, pure HTTP 302 redirects, 14-day click velocity charts, downloadable QR codes, and real-time click telemetry built with Next.js and PostgreSQL.",
    url: "https://lnkp.vercel.app",
    siteName: "LinkPulse",
    images: [
      {
        url: "/og-dashboard.png",
        width: 1440,
        height: 900,
        alt: "LinkPulse dark-mode URL shortener and real-time click analytics dashboard",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "LinkPulse — URL Shortener & Real-Time Click Analytics",
    description:
      "Custom short URLs, HTTP 302 redirects, 14-day click velocity charts, and downloadable QR codes.",
    images: ["/og-dashboard.png"],
  },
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
