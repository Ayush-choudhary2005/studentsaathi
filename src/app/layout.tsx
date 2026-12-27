import type { Metadata } from "next";
import { Anek_Devanagari } from "next/font/google";
import "./globals.css";

const anek = Anek_Devanagari({
  variable: "--font-anek",
  // Only preload Latin. The browser still fetches the 700 KB+ Devanagari file when a page shows Hindi.
  subsets: ["latin"],
  axes: ["wdth"],
});

export const metadata: Metadata = {
  title: "StudentSaathi | SSC, banking and railway exam preparation",
  description:
    "Notes, practice tests and exam updates for SSC, banking and railway exams, in Hindi and English.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={anek.variable} data-scroll-behavior="smooth">
      <body>{children}</body>
    </html>
  );
}
