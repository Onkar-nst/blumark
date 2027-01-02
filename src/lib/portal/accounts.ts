import "server-only";
import { sendPasswordLink } from "./access-email";
import { text, type FormState } from "./input";
import type { Role } from "./roles";
import type { Profile } from "./session";
import { adminClient } from "./supabase";

/** Creates a login and emails it. Check the signed-in person's role before calling. */
export async function createAccount(
  form: FormData,
  role: Role,
  details: { phone?: string; address?: string } = {},
): Promise<FormState> {
  const full_name = text(form, "name", 120);
  const email = text(form, "email", 200).toLowerCase();
  if (!full_name) return { error: "Enter a name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };

  const admin = adminClient();
  const created = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (created.error) {
    if (created.error.code === "email_exists") return { error: "This email already has an account." };
    console.error("[createAccount]", created.error.message);
    return { error: "The account could not be created. Please try again." };
  }
  const added = await admin.from("profiles").insert({ id: created.data.user.id, email, full_name, role, ...details });
  if (added.error) {
    await admin.auth.admin.deleteUser(created.data.user.id);
    console.error("[createAccount]", added.error.message);
    return { error: "The account could not be created. Please try again." };
  }
  try {
    await sendPasswordLink({ email, full_name }, "invite");
  } catch (err) {
    console.error("[createAccount] email", err);
    return { error: `${full_name} was added, but the email could not be sent. Use "Send login email" to try again.` };
  }
  return { message: `${full_name} was added. A login email was sent to ${email}.` };
}

/** The account with this id, only if it has one of the given roles. */
export async function findAccount(id: string, roles: readonly Role[]): Promise<Profile | null> {
  const { data } = await adminClient()
    .from("profiles")
    .select("id, email, full_name, role, active")
    .eq("id", id)
    .in("role", [...roles])
    .maybeSingle<Profile>();
  return data;
}

export async function emailLogin(person: Profile): Promise<FormState> {
  if (!person.active) return { error: "Turn access on first." };
  try {
    await sendPasswordLink(person, "invite");
  } catch (err) {
    console.error("[emailLogin]", err);
    return { error: "The email could not be sent. Please try again." };
  }
  return { message: "Login email sent." };
}

export async function changeAccount(id: string, change: Partial<Pick<Profile, "role" | "active" | "full_name"> & { phone: string; address: string }>): Promise<FormState> {
  const { error } = await adminClient().from("profiles").update(change).eq("id", id);
  if (error) {
    console.error("[changeAccount]", error.message);
    return { error: "The change could not be saved. Please try again." };
  }
  return { message: "Saved." };
}
