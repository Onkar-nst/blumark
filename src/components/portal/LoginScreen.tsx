import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import Logo from "@/components/ui/Logo";

/** Layout of /login only: photo on the left (a band on top on phones), form on the right. */
export default function LoginScreen({ children }: { children: ReactNode }) {
  return (
    <main className="grid flex-1 grid-rows-[auto_1fr] bg-white lg:grid-cols-[1.1fr_1fr] lg:grid-rows-1">
      <section className="relative isolate flex min-h-56 flex-col justify-between gap-10 overflow-hidden bg-navy-950 p-5 sm:min-h-72 sm:p-8 lg:p-12">
        <Image
          src="/images/site/hero-warehouse.webp"
          alt=""
          fill
          preload
          sizes="(min-width: 1024px) 53vw, 100vw"
          className="-z-20 object-cover object-[82%_60%]"
        />
        <div className="absolute inset-0 -z-10 bg-linear-to-t from-navy-950/90 via-navy-950/25 to-navy-950/60" />
        <Logo light className="self-start" />
        <div className="max-w-lg text-white">
          <p className="font-display text-4xl leading-[0.95] font-bold uppercase sm:text-5xl lg:text-7xl">
            Welcome to Blumark
          </p>
          <p className="mt-3 text-sm text-white/80 sm:text-base lg:mt-5 lg:text-lg">
            One login for our customers and our team.
          </p>
        </div>
        <div className="hazard absolute inset-x-0 bottom-0 h-1.5" aria-hidden />
      </section>

      <section className="flex flex-col px-5 py-8 sm:px-8 lg:px-12 lg:py-12">
        <Link href="/" className="hidden self-end text-sm font-medium text-muted hover:text-ink lg:block">
          Back to website
        </Link>
        <div className="mx-auto w-full max-w-md lg:my-auto">
          <h1 className="text-5xl leading-none text-ink sm:text-6xl">Login</h1>
          <p className="mt-3 leading-relaxed text-muted">Use the email address where you received your Blumark login.</p>
          <div className="mt-8">{children}</div>
          <p className="mt-8 border-t border-line pt-6 text-sm text-muted">
            Don&apos;t have a login?{" "}
            <Link href="/contact" className="font-medium text-brand hover:underline">Contact Blumark</Link>
          </p>
        </div>
      </section>
    </main>
  );
}
