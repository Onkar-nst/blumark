import type { Metadata } from "next";
import type { ReactNode } from "react";

// Everything here depends on who is signed in, so pages wait for the session instead of prerendering.
export const instant = false;
export const metadata: Metadata = { robots: { index: false, follow: false } };

export default function PortalLayout({ children }: { children: ReactNode }) {
  return children;
}
