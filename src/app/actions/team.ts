"use server";

import { revalidatePath } from "next/cache";
import { sendPasswordLink } from "@/lib/portal/access-email";
import { isStaffRole, staffRoles } from "@/lib/portal/roles";
import { requireStaff, type Profile } from "@/lib/portal/session";
import { adminClient } from "@/lib/portal/supabase";

export type TeamState = { error?: string; message?: string };

export async function addMember(_prev: TeamState, form: FormData): Promise<TeamState> {
  await requireStaff("team.manage");
  const full_name = String(form.get("name") ?? "").trim().slice(0, 120);
  const email = String(form.get("email") ?? "").trim().toLowerCase().slice(0, 200);
  const role = form.get("role");
  if (!full_name) return { error: "Enter a name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { error: "Enter a valid email address." };
  if (!isStaffRole(role)) return { error: "Choose a role." };

  const admin = adminClient();
  const created = await admin.auth.admin.createUser({ email, email_confirm: true });
  if (created.error) {
    if (created.error.code === "email_exists") return { error: "This email already has an account." };
    console.error("[addMember]", created.error.message);
    return { error: "The account could not be created. Please try again." };
  }
  const added = await admin.from("profiles").insert({ id: created.data.user.id, email, full_name, role });
  if (added.error) {
    await admin.auth.admin.deleteUser(created.data.user.id);
    console.error("[addMember]", added.error.message);
    return { error: "The account could not be created. Please try again." };
  }
  revalidatePath("/admin/team");
  try {
    await sendPasswordLink({ email, full_name }, "invite");
  } catch (err) {
    console.error("[addMember] email", err);
    return { error: `${full_name} was added, but the email could not be sent. Use "Send login email" to try again.` };
  }
  return { message: `${full_name} was added. A login email was sent to ${email}.` };
}

export async function updateMember(_prev: TeamState, form: FormData): Promise<TeamState> {
  const me = await requireStaff("team.manage");
  const id = String(form.get("id") ?? "");
  const intent = form.get("intent");
  // Also guarantees that one active Super Admin always remains.
  if (id === me.id) return { error: "You can't change your own access." };

  const admin = adminClient();
  const { data: member } = await admin
    .from("profiles")
    .select("id, email, full_name, role, active")
    .eq("id", id)
    .in("role", [...staffRoles])
    .maybeSingle<Profile>();
  if (!member) return { error: "Team member not found." };

  if (intent === "email") {
    if (!member.active) return { error: "Turn access on first." };
    try {
      await sendPasswordLink(member, "invite");
    } catch (err) {
      console.error("[updateMember] email", err);
      return { error: "The email could not be sent. Please try again." };
    }
    return { message: "Login email sent." };
  }

  const role = form.get("role");
  let change: Partial<Pick<Profile, "role" | "active">>;
  if (intent === "role" && isStaffRole(role)) change = { role };
  else if (intent === "on" || intent === "off") change = { active: intent === "on" };
  else return { error: "Nothing to change." };

  const { error } = await admin.from("profiles").update(change).eq("id", member.id);
  if (error) {
    console.error("[updateMember]", error.message);
    return { error: "The change could not be saved. Please try again." };
  }
  revalidatePath("/admin/team");
  return { message: "Saved." };
}
