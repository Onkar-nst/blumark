import type { CookieOptions } from "@supabase/ssr";

function required(name: string, value: string | undefined): string {
  if (!value) throw new Error(`${name} is not set`);
  return value.trim();
}

export const supabaseUrl = () => required("NEXT_PUBLIC_SUPABASE_URL", process.env.NEXT_PUBLIC_SUPABASE_URL);
export const supabaseKey = () =>
  required("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);
export const supabaseSecret = () => required("SUPABASE_SECRET_KEY", process.env.SUPABASE_SECRET_KEY);

// The browser never talks to Supabase directly, so page scripts don't need to read the session.
export const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

/** Base address for links in emails. Never taken from the request, which a visitor can fake. */
export function siteUrl(): string {
  const { SITE_URL, VERCEL_ENV, VERCEL_PROJECT_PRODUCTION_URL, VERCEL_BRANCH_URL, VERCEL_URL, PORT } = process.env;
  if (SITE_URL) return SITE_URL.trim().replace(/\/$/, "");
  const host = VERCEL_ENV === "production" ? VERCEL_PROJECT_PRODUCTION_URL : (VERCEL_BRANCH_URL ?? VERCEL_URL);
  return host ? `https://${host}` : `http://localhost:${PORT || 3000}`;
}
