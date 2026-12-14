import Link from "next/link";

import { SiteMenu } from "@/components/site-menu";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-navy/10 bg-white/85 backdrop-blur">
      <div
        aria-hidden
        className="h-1 w-full bg-gradient-to-r from-racing-orange via-racing-red to-navy"
      />
      <div className="mx-auto flex min-h-16 w-full max-w-5xl items-center justify-between gap-4 px-4 py-2 sm:px-6">
        <Link
          href="/"
          className="text-sm font-bold uppercase tracking-widest text-charcoal transition-colors hover:text-racing-red"
        >
          Yanjun He
        </Link>
        <SiteMenu />
      </div>
    </header>
  );
}
