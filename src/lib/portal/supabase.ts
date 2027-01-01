import "server-only";
import { cookies } from "next/headers";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookieOptions, supabaseKey, supabaseSecret, supabaseUrl } from "./config";

const stateless = { auth: { persistSession: false, autoRefreshToken: false } };

/** Acts as the signed-in person: the database's own access rules apply. */
export async function userClient() {
  const store = await cookies();
  return createServerClient(supabaseUrl(), supabaseKey(), {
    cookieOptions,
    cookies: {
      getAll: () => store.getAll(),
      setAll: (list) => {
        try {
          list.forEach(({ name, value, options }) => store.set(name, value, options));
        } catch {
          // Pages can't set cookies; proxy.ts refreshes the session instead.
        }
      },
    },
  });
}

/** Signed in as nobody and stores nothing. Used to check one-time email links. */
export const anonClient = () => createClient(supabaseUrl(), supabaseKey(), stateless);

/** Skips every database access rule. Only use after checking the person's role. */
export const adminClient = () => createClient(supabaseUrl(), supabaseSecret(), stateless);
