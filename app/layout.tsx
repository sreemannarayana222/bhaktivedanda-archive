import type { Metadata } from "next";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

export const metadata: Metadata = {
  title: "Bhaktivedanta Verbatim Archive | Śrīla Prabhupāda Quotes & Purports",
  description:
    "A curated verbatim archive of His Divine Grace A.C. Bhaktivedanta Swami Prabhupāda's quotes, purports, lectures, and letters with synonym-aware search and chronological timeline.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-[#faf6ee] text-[#1d1813]">
        <SiteHeader />
        <main className="flex-1">{children}</main>
        <footer className="border-t border-[#e4d9c5] bg-[#f4ede0]/70 py-8 mt-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#6a5d4f]">
            <div>
              <p className="font-serif text-sm text-[#3d3227]">
                Bhaktivedanta Verbatim Archive
              </p>
              <p className="mt-0.5">
                Preserving exact words, diacritics, and citations of His Divine
                Grace A.C. Bhaktivedanta Swami Prabhupāda.
              </p>
            </div>
            <p className="font-mono text-[11px] text-[#837463]">
              Verbatim texts preserved without paraphrase
            </p>
          </div>
        </footer>
      </body>
    </html>
  );
}
