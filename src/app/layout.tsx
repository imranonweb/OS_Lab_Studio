import type { Metadata } from "next";
import { Geist, JetBrains_Mono } from "next/font/google";
import { AppShell } from "@/components/layout/app-shell";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "OS Lab Studio — Interactive Operating System Concepts Simulator",
    template: "%s | OS Lab Studio",
  },
  description:
    "Understand, simulate, and visualize CPU scheduling, fixed-partition memory allocation, and page replacement algorithms powered by C11 compiled to WebAssembly.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${jetbrainsMono.variable} dark`}>
      <body className="min-h-screen bg-[#09090B] text-[#FAFAFA] font-sans antialiased selection:bg-[#38BDF8]/25 selection:text-[#FAFAFA]">
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
