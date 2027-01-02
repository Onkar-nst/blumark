"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { isId } from "@/lib/portal/db";
import { saveError, text, wholeNumber, type FormState } from "@/lib/portal/input";
import { requireStaff } from "@/lib/portal/session";
import { adminClient } from "@/lib/portal/supabase";

const refresh = () => revalidatePath("/admin", "layout");

/** Adds a machine model, or saves the one with this id. */
export async function saveProduct(id: string | null, _prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("inventory.manage");
  const product = { name: text(form, "name", 160), category: text(form, "category", 80) };
  if (!product.name) return { error: "Enter the machine name." };
  const table = adminClient().from("products");
  const saved = id
    ? await table.update({ ...product, active: form.get("active") === "on" }).eq("id", isId(id) ? id : "").select("id")
    : await table.insert(product).select("id");
  if (saved.error) return saveError("saveProduct", saved.error, "A machine with this name already exists.");
  if (!saved.data.length) return { error: "Machine not found." };
  refresh();
  return { message: id ? "Saved." : `${product.name} was added.` };
}

function readPart(form: FormData) {
  const low_at = wholeNumber(form, "low_at");
  const part = { part_no: text(form, "part_no", 80).toUpperCase(), name: text(form, "name", 160), low_at: low_at ?? 0 };
  if (!part.part_no) return { error: "Enter the part number." };
  if (!part.name) return { error: "Enter the part name." };
  if (low_at === null) return { error: "Enter a whole number for the low stock level." };
  return { part };
}
const samePart = "This part number already exists.";

export async function addPart(_prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireStaff("inventory.manage");
  const { part, error } = readPart(form);
  if (!part) return { error };
  const stock = wholeNumber(form, "stock");
  if (stock === null) return { error: "Enter a whole number for the stock." };

  const admin = adminClient();
  const saved = await admin.from("parts").insert(part).select("id").single<{ id: string }>();
  if (saved.error) return saveError("addPart", saved.error, samePart);
  if (stock > 0) {
    const moved = await admin.rpc("move_stock", { p_part: saved.data.id, p_change: stock, p_reason: "opening", p_note: "", p_by: me.id });
    if (moved.error) {
      await admin.from("parts").delete().eq("id", saved.data.id);
      return saveError("addPart", moved.error, "");
    }
  }
  refresh();
  redirect(`/admin/inventory/${saved.data.id}`); // next step: choose the machines it fits
}

export async function savePart(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("inventory.manage");
  if (!isId(id)) return { error: "Part not found." };
  const { part, error } = readPart(form);
  if (!part) return { error };
  const saved = await adminClient().from("parts").update({ ...part, active: form.get("active") === "on" }).eq("id", id).select("id");
  if (saved.error) return saveError("savePart", saved.error, samePart);
  if (!saved.data.length) return { error: "Part not found." };
  refresh();
  return { message: "Saved." };
}

export async function savePartMachines(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("inventory.manage");
  const products = form.getAll("product").filter(isId);
  if (!isId(id)) return { error: "Part not found." };
  const saved = await adminClient().rpc("set_part_products", { p_part: id, p_products: products });
  if (saved.error) return saveError("savePartMachines", saved.error, "");
  refresh();
  return { message: `Saved. This part fits ${products.length} ${products.length === 1 ? "machine" : "machines"}.` };
}

export async function changeStock(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireStaff("inventory.manage");
  const reason = text(form, "reason", 20);
  const quantity = wholeNumber(form, "quantity");
  if (!isId(id)) return { error: "Part not found." };
  if (!quantity) return { error: "Enter a quantity of 1 or more." };
  const kinds: Record<string, { sign: 1 | -1; reason: string }> = {
    received: { sign: 1, reason: "received" },
    used: { sign: -1, reason: "used" },
    "correct-up": { sign: 1, reason: "correction" },
    "correct-down": { sign: -1, reason: "correction" },
  };
  if (!Object.hasOwn(kinds, reason)) return { error: "Choose what happened." };
  const kind = kinds[reason];
  const moved = await adminClient().rpc("move_stock", {
    p_part: id,
    p_change: kind.sign * quantity,
    p_reason: kind.reason,
    p_note: text(form, "note", 200),
    p_by: me.id,
  });
  if (moved.error?.code === "23514") return { error: "There isn't that much in stock." };
  if (moved.error) return saveError("changeStock", moved.error, "");
  refresh();
  return { message: `Saved. Stock is now ${moved.data}.` };
}
