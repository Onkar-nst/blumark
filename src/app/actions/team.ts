"use server";

import { revalidatePath } from "next/cache";
import { changeAccount, createAccount, emailLogin, findAccount } from "@/lib/portal/accounts";
import type { FormState } from "@/lib/portal/input";
import { isStaffRole, staffRoles } from "@/lib/portal/roles";
import { requireStaff } from "@/lib/portal/session";

export async function addMember(_prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("team.manage");
  const role = form.get("role");
  if (!isStaffRole(role)) return { error: "Choose a role." };
  const result = await createAccount(form, role);
  revalidatePath("/admin/team");
  return result;
}

export async function updateMember(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireStaff("team.manage");
  const id = String(form.get("id") ?? "");
  // Also guarantees that one active Super Admin always remains.
  if (id === me.id) return { error: "You can't change your own access." };
  const member = await findAccount(id, staffRoles);
  if (!member) return { error: "Team member not found." };

  const intent = form.get("intent");
  if (intent === "email") return emailLogin(member);
  const role = form.get("role");
  let result: FormState = { error: "Nothing to change." };
  if (intent === "role" && isStaffRole(role)) result = await changeAccount(member.id, { role });
  else if (intent === "on" || intent === "off") result = await changeAccount(member.id, { active: intent === "on" });
  revalidatePath("/admin/team");
  return result;
}
