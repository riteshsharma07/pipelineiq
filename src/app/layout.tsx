import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"),
  title: {
    default: "PipelineIQ | Sales Pipeline Forecasting CRM",
    template: "%s | PipelineIQ",
  },
  description: "PipelineIQ helps lean B2B sales teams manage deals, forecast revenue, and keep next steps visible.",
  alternates: { canonical: "/" },
  openGraph: {
    title: "PipelineIQ | Sales Pipeline Forecasting CRM",
    description: "A focused CRM for deal tracking, weighted forecasting, and revenue operations review.",
    url: "/",
    siteName: "PipelineIQ",
    images: [{ url: "/opengraph-image", width: 1200, height: 630, alt: "PipelineIQ dashboard preview" }],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "PipelineIQ | Sales Pipeline Forecasting CRM",
    description: "Track B2B deals, forecast revenue, and keep sales follow-up sharp.",
    images: ["/opengraph-image"],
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
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
