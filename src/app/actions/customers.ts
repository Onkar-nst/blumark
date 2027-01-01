"use server";

import { revalidatePath } from "next/cache";
import { changeAccount, createAccount, emailLogin, findAccount, type FormState } from "@/lib/portal/accounts";
import { requireStaff } from "@/lib/portal/session";

export async function addCustomer(_prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("customers.manage");
  const result = await createAccount(form, "customer");
  revalidatePath("/admin/customers");
  return result;
}

export async function updateCustomer(_prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("customers.manage");
  // Only customers: Sales must not be able to change a team member from here.
  const customer = await findAccount(String(form.get("id") ?? ""), ["customer"]);
  if (!customer) return { error: "Customer not found." };

  const intent = form.get("intent");
  if (intent === "email") return emailLogin(customer);
  if (intent !== "on" && intent !== "off") return { error: "Nothing to change." };
  const result = await changeAccount(customer.id, { active: intent === "on" });
  revalidatePath("/admin/customers");
  return result;
}
