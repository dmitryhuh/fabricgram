import type { Metadata, Viewport } from "next";
import { Onest } from "next/font/google";
import { SITE } from "@/lib/legal";
import "./globals.css";

const onest = Onest({ variable: "--font-onest", subsets: ["latin", "cyrillic"] });

const DESCRIPTION = "Общение, лента и подарки в одном месте";

export const metadata: Metadata = {
  title: SITE,
  description: DESCRIPTION,
  openGraph: { title: SITE, description: DESCRIPTION, siteName: SITE, locale: "ru_RU", type: "website" },
};

export const viewport: Viewport = { themeColor: "#F4F4F5" };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ru" className={`${onest.variable} h-full antialiased`}>
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}