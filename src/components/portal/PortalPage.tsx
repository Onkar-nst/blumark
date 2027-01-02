import type { ReactNode } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Profile } from "@/lib/portal/session";
import PortalHeader from "./PortalHeader";

export default function PortalPage({
  profile,
  title,
  text,
  photo = false,
  back,
  actions,
  children,
}: {
  profile: Profile;
  title: string;
  text: string;
  /** Show the title on a wide photo, for the first page after login. */
  photo?: boolean;
  /** Link above the title, back to the list. */
  back?: { href: string; label: string };
  /** Buttons on the photo. */
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="flex flex-1 flex-col lg:flex-row">
      <PortalHeader profile={profile} />
      <main className="min-w-0 flex-1 bg-surface">
        <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
          {photo ? (
            <div className="relative isolate flex min-h-52 flex-col justify-end overflow-hidden rounded-xl bg-navy-950 p-6 pb-8 text-white sm:p-8 sm:pb-10">
              <Image src="/images/site/about-hero.webp" alt="" fill preload sizes="(min-width: 1024px) 70vw, 100vw" className="-z-20 object-cover object-[75%_60%]" />
              <div className="absolute inset-0 -z-10 bg-linear-to-r from-navy-950/90 via-navy-950/65 to-navy-950/10" />
              <h1 className="max-w-xl text-4xl leading-[0.95] break-words sm:text-5xl">{title}</h1>
              <p className="mt-3 text-white/80">{text}</p>
              {actions && <div className="mt-5 flex flex-wrap gap-2">{actions}</div>}
              <div className="hazard absolute inset-x-0 bottom-0 h-1.5" aria-hidden />
            </div>
          ) : (
            <>
              {back && (
                <Link href={back.href} className="mb-4 inline-flex items-center gap-2 text-sm font-medium text-muted hover:text-ink">
                  <ArrowLeft className="size-4" aria-hidden /> {back.label}
                </Link>
              )}
              <h1 className="text-4xl leading-none break-words text-ink sm:text-5xl">{title}</h1>
              <p className="mt-3 max-w-2xl text-muted">{text}</p>
            </>
          )}
          {children && <div className="mt-6 sm:mt-8">{children}</div>}
        </div>
      </main>
    </div>
  );
}
