"use server";

import { redirect } from "next/navigation";
import { after } from "next/server";
import { sendPasswordLink } from "@/lib/portal/access-email";
import { homeFor } from "@/lib/portal/roles";
import type { Profile } from "@/lib/portal/session";
import { adminClient, anonClient, userClient } from "@/lib/portal/supabase";

export type AuthState = { error?: string; done?: boolean; email?: string };

const PASSWORD_MIN = 10;
const text = (form: FormData, key: string, max = 200) => String(form.get(key) ?? "").trim().slice(0, max);

export async function login(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = text(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password.", email };

  const supabase = await userClient();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) {
    if (error.code === "invalid_credentials") return { error: "Wrong email or password.", email };
    if (error.status === 429) return { error: "Too many attempts. Please wait a few minutes and try again.", email };
    console.error("[login]", error.code, error.message);
    return { error: "We couldn't sign you in right now. Please try again.", email };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, active")
    .eq("id", data.user.id)
    .maybeSingle<Pick<Profile, "role" | "active">>();
  if (!profile?.active) {
    await supabase.auth.signOut({ scope: "local" });
    return { error: "This account doesn't have access. Please contact Blumark.", email };
  }
  redirect(homeFor(profile.role));
}

export async function logout() {
  await (await userClient()).auth.signOut({ scope: "local" });
  redirect("/login");
}

export async function forgotPassword(_prev: AuthState, form: FormData): Promise<AuthState> {
  const email = text(form, "email").toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address.", email };

  // Runs after the reply, so neither the message nor its speed reveals who has an account.
  after(async () => {
    try {
      const admin = adminClient();
      const { data: person } = await admin
        .from("profiles")
        .select("id, email, full_name")
        .eq("email", email)
        .eq("active", true)
        .maybeSingle<Pick<Profile, "id" | "email" | "full_name">>();
      if (!person) return;
      const { data } = await admin.auth.admin.getUserById(person.id);
      const last = data.user?.recovery_sent_at;
      if (last && Date.now() - Date.parse(last) < 60_000) return; // at most one email a minute
      await sendPasswordLink(person, "reset");
    } catch (err) {
      console.error("[forgotPassword]", err);
    }
  });
  return { done: true, email };
}

export async function setPassword(_prev: AuthState, form: FormData): Promise<AuthState> {
  const token = text(form, "token", 500);
  const password = String(form.get("password") ?? "");
  // Check the password first: the link can only be used once.
  if (password.length < PASSWORD_MIN) return { error: `Use at least ${PASSWORD_MIN} characters.` };
  if (new TextEncoder().encode(password).length > 72) return { error: "That password is too long." };
  if (password !== form.get("confirm")) return { error: "The two passwords don't match." };

  const { data, error } = await anonClient().auth.verifyOtp({ token_hash: token, type: "recovery" });
  if (error || !data.user || !data.session) {
    return { error: "This link has expired or was already used. Please ask for a new one." };
  }
  const admin = adminClient();
  const updated = await admin.auth.admin.updateUserById(data.user.id, { password });
  if (updated.error) {
    console.error("[setPassword]", updated.error.message);
    return { error: "We couldn't save that password. Please ask for a new link and try another password." };
  }
  // Sign out everywhere, in case someone else knew the old password.
  await admin.auth.admin.signOut(data.session.access_token, "global");
  return { done: true };
}
