import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { userClient } from "./supabase";
import { can, homeFor, type Permission, type Role } from "./roles";

export type Profile = { id: string; email: string; full_name: string; role: Role; active: boolean };

/** The signed-in person, or null when signed out, switched off, or without a profile. */
export const getProfile = cache(async (): Promise<Profile | null> => {
  await connection(); // the session check reads the clock, so it can only run during a real request
  const supabase = await userClient();
  const { data } = await supabase.auth.getUser(); // asks Supabase, so a deleted login stops working at once
  if (!data.user) return null;
  const { data: profile, error } = await supabase
    .from("profiles")
    .select("id, email, full_name, role, active")
    .eq("id", data.user.id)
    .maybeSingle<Profile>();
  if (error) throw new Error(`Could not load profile: ${error.message}`);
  return profile?.active ? profile : null;
});

/** Call at the top of every admin page and action. A layout check alone would not protect them. */
export async function requireStaff(permission?: Permission): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.role === "customer") redirect(homeFor(profile.role));
  if (permission && !can(profile.role, permission)) redirect("/admin");
  return profile;
}

export async function requireCustomer(): Promise<Profile> {
  const profile = await getProfile();
  if (!profile) redirect("/login");
  if (profile.role !== "customer") redirect(homeFor(profile.role));
  return profile;
}
