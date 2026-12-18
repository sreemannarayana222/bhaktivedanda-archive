"use client";

import { BookOpen, Clock, Lock, Search } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

const NAV_ITEMS = [
  { href: "/", label: "Archive", icon: Search },
  { href: "/timeline", label: "Timeline", icon: Clock },
  { href: "/admin", label: "Admin", icon: Lock },
];

function NavLinks() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary navigation"
      className="flex items-center gap-1 sm:gap-1.5"
    >
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
        const active =
          href === "/"
            ? pathname === "/" || pathname.startsWith("/entry/")
            : pathname.startsWith(href);

        return (
          <Link
            key={href}
            href={href}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium transition-colors ${
              active
                ? "bg-[#9e4711] text-white shadow-xs"
                : "text-[#4c4034] hover:bg-[#efe5d5] hover:text-[#1d1813]"
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            <span>{label}</span>
          </Link>
        );
      })}
    </nav>
  );
}

function StaticNavFallback() {
  return (
    <nav
      aria-label="Primary navigation"
      className="flex items-center gap-1 sm:gap-1.5"
    >
      {NAV_ITEMS.map(({ href, label, icon: Icon }) => (
        <Link
          key={href}
          href={href}
          className="inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm font-medium text-[#4c4034] hover:bg-[#efe5d5] hover:text-[#1d1813] transition-colors"
        >
          <Icon className="h-3.5 w-3.5" />
          <span>{label}</span>
        </Link>
      ))}
    </nav>
  );
}

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-[#e4d9c5] bg-[#faf6ee]/95 backdrop-blur-md">
      <div className="mx-auto max-w-6xl px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3 group min-w-0">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#d6c5a9] bg-[#fffaf0] text-[#9e4711] shadow-xs group-hover:border-[#9e4711]/50 transition-colors">
            <BookOpen className="h-4.5 w-4.5" />
          </span>
          <div className="min-w-0">
            <span className="block truncate font-serif text-lg sm:text-xl font-semibold tracking-tight text-[#1d1813]">
              Bhaktivedanta Archive
            </span>
            <span className="hidden sm:block truncate text-[11px] tracking-wide uppercase text-[#756656]">
              Verbatim Quotes &amp; Purports · Śrīla Prabhupāda
            </span>
          </div>
        </Link>

        <Suspense fallback={<StaticNavFallback />}>
          <NavLinks />
        </Suspense>
      </div>
    </header>
  );
}
