import type { Metadata } from "next";

import { PortfolioAdmin } from "@/components/portfolio-admin/portfolio-admin";

export const metadata: Metadata = {
  title: "Portfolio Admin — Yanjun He",
  robots: { index: false, follow: false },
};

export default function PortfolioAdminPage() {
  return (
    <section className="mx-auto w-full max-w-6xl px-6 py-16">
      <div className="flex items-center gap-2">
        <span aria-hidden className="block h-3 w-1.5 -skew-x-12 bg-racing-red" />
        <h1 className="text-3xl font-semibold tracking-tight text-charcoal">Portfolio admin</h1>
      </div>
      <p className="mt-3 max-w-2xl text-zinc-600">
        Final project admin: create, edit, delete, and link Experience, Project, Skill, and Evidence records — stored in
        PostgreSQL through Prisma. Write operations require the admin token.
      </p>
      <div className="mt-10">
        <PortfolioAdmin />
      </div>
    </section>
  );
}
