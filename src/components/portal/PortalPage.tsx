import type { ReactNode } from "react";
import type { Profile } from "@/lib/portal/session";
import PortalHeader from "./PortalHeader";

export default function PortalPage({
  profile,
  title,
  text,
  children,
}: {
  profile: Profile;
  title: string;
  text: string;
  children?: ReactNode;
}) {
  return (
    <>
      <PortalHeader profile={profile} />
      <main className="flex-1 bg-surface">
        <div className="container-x py-8 sm:py-12">
          <h1 className="text-4xl leading-none text-ink sm:text-5xl">{title}</h1>
          <p className="mt-3 max-w-2xl text-muted">{text}</p>
          {children && <div className="mt-8">{children}</div>}
        </div>
      </main>
    </>
  );
}
