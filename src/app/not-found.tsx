import type { Metadata } from "next";
import Link from "next/link";
import SiteShell from "@/components/layout/SiteShell";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <SiteShell>
      <section className="container-x py-24 text-center sm:py-32">
        <h1 className="text-5xl text-ink sm:text-6xl">Page not found</h1>
        <p className="mt-4 text-lg text-muted">This page doesn&apos;t exist or has been moved.</p>
        <Link href="/" className="btn-dark mt-8">Go to the home page</Link>
      </section>
    </SiteShell>
  );
}
