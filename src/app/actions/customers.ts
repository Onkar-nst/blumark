"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { changeAccount, createAccount, emailLogin, findAccount } from "@/lib/portal/accounts";
import { isDate } from "@/lib/portal/dates";
import { isId } from "@/lib/portal/db";
import { saveError, text, type FormState } from "@/lib/portal/input";
import { requireStaff } from "@/lib/portal/session";
import { adminClient } from "@/lib/portal/supabase";

// Only customers: Sales must not be able to change a team member from here.
const findCustomer = (id: string) => (isId(id) ? findAccount(id, ["customer"]) : null);
const contact = (form: FormData) => ({ phone: text(form, "phone", 40), address: text(form, "address", 500) });

export async function addCustomer(_prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("customers.manage");
  const result = await createAccount(form, "customer", contact(form));
  revalidatePath("/admin/customers");
  return result;
}

export async function updateCustomer(_prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("customers.manage");
  const customer = await findCustomer(text(form, "id", 40));
  if (!customer) return { error: "Customer not found." };

  const intent = form.get("intent");
  if (intent === "email") return emailLogin(customer);
  if (intent !== "on" && intent !== "off") return { error: "Nothing to change." };
  const result = await changeAccount(customer.id, { active: intent === "on" });
  revalidatePath("/admin/customers", "layout");
  return result;
}

export async function saveCustomer(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("customers.manage");
  const customer = await findCustomer(id);
  if (!customer) return { error: "Customer not found." };
  const full_name = text(form, "name", 120);
  if (!full_name) return { error: "Enter a name." };
  const result = await changeAccount(customer.id, { full_name, ...contact(form) });
  revalidatePath("/admin/customers", "layout");
  return result;
}

function readMachine(form: FormData) {
  const machine = {
    product_id: text(form, "product_id", 40),
    serial_no: text(form, "serial_no", 80).toUpperCase(),
    sold_on: text(form, "sold_on", 10),
    warranty_until: text(form, "warranty_until", 10) || null,
    notes: text(form, "notes", 500),
  };
  if (!isId(machine.product_id)) return { error: "Choose a machine." };
  if (!machine.serial_no) return { error: "Enter the serial number." };
  if (!isDate(machine.sold_on)) return { error: "Enter the date of sale." };
  if (machine.warranty_until && !isDate(machine.warranty_until)) return { error: "Enter a valid warranty date." };
  if (machine.warranty_until && machine.warranty_until < machine.sold_on) return { error: "The warranty can't end before the date of sale." };
  return { machine };
}
const sameSerial = "This serial number is already saved for a sold machine.";

export async function addSoldMachine(customerId: string, _prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("customers.manage");
  const customer = await findCustomer(customerId);
  if (!customer) return { error: "Customer not found." };
  const { machine, error } = readMachine(form);
  if (!machine) return { error };
  const saved = await adminClient().from("sold_machines").insert({ ...machine, customer_id: customer.id });
  if (saved.error) return saveError("addSoldMachine", saved.error, sameSerial);
  revalidatePath("/admin/customers", "layout");
  return { message: `Machine ${machine.serial_no} was added.` };
}

export async function saveSoldMachine(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("customers.manage");
  if (!isId(id)) return { error: "Machine not found." };
  const { machine, error } = readMachine(form);
  if (!machine) return { error };
  const saved = await adminClient().from("sold_machines").update(machine).eq("id", id).select("id");
  if (saved.error) return saveError("saveSoldMachine", saved.error, sameSerial);
  if (!saved.data.length) return { error: "Machine not found." };
  revalidatePath("/admin/customers", "layout");
  return { message: "Saved." };
}

export async function removeSoldMachine(id: string): Promise<FormState> {
  await requireStaff("customers.manage");
  if (!isId(id)) return { error: "Machine not found." };
  const removed = await adminClient().from("sold_machines").delete().eq("id", id).select("customer_id");
  if (removed.error) return saveError("removeSoldMachine", removed.error, "");
  revalidatePath("/admin/customers", "layout");
  if (!removed.data.length) return { error: "Machine not found." };
  redirect(`/admin/customers/${removed.data[0].customer_id}`);
}
