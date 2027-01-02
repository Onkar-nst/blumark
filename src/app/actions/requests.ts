"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { sendEnquiryEmail } from "@/lib/mailer";
import { isId, requestStatus } from "@/lib/portal/db";
import { saveError, text, wholeNumber, type FormState } from "@/lib/portal/input";
import { requireCustomer, requireStaff } from "@/lib/portal/session";
import { adminClient } from "@/lib/portal/supabase";

type Machine = { serial_no: string; product: { name: string; product_parts: { part: { id: string; part_no: string; name: string; active: boolean } }[] } };

export async function requestPart(machineId: string, partId: string, _prev: FormState, form: FormData): Promise<FormState> {
  const me = await requireCustomer();
  const quantity = wholeNumber(form, "quantity");
  const note = text(form, "note", 500);
  if (!quantity || quantity > 999) return { error: "Enter a quantity from 1 to 999." };
  if (!isId(machineId) || !isId(partId)) return { error: "This part is not available for your machine." };

  // Only for the customer's own machine, and only a visible part that fits it.
  const db = adminClient();
  const { data: machine } = await db
    .from("sold_machines")
    .select("serial_no, product:products(name, product_parts(part:parts(id, part_no, name, active)))")
    .eq("id", machineId)
    .eq("customer_id", me.id)
    .maybeSingle<Machine>();
  const part = machine?.product.product_parts.find((p) => p.part.id === partId && p.part.active)?.part;
  if (!machine || !part) return { error: "This part is not available for your machine." };

  const saved = await db
    .from("part_requests")
    .insert({ customer_id: me.id, part_id: part.id, sold_machine_id: machineId, quantity, note });
  if (saved.error) return saveError("requestPart", saved.error, "You already have an open request for this part.");

  // The request is saved and listed in the admin panel even if this email fails.
  after(async () => {
    try {
      await sendEnquiryEmail({
        heading: "New spare part request",
        subject: `Spare part request: ${part.name} (${me.full_name})`,
        replyToName: me.full_name,
        replyToEmail: me.email,
        fields: [
          { label: "Customer", value: me.full_name },
          { label: "Email", value: me.email },
          { label: "Part", value: `${part.name} (${part.part_no})` },
          { label: "Quantity", value: String(quantity) },
          { label: "Machine", value: `${machine.product.name} (${machine.serial_no})` },
        ],
        message: note,
      });
    } catch (err) {
      console.error("[requestPart] email", err);
    }
  });
  revalidatePath("/account", "layout");
  return { message: "Request sent. Blumark will contact you." };
}

export async function updateRequest(id: string, _prev: FormState, form: FormData): Promise<FormState> {
  await requireStaff("requests.manage");
  const status = text(form, "status", 20);
  if (!isId(id)) return { error: "Request not found." };
  if (!Object.hasOwn(requestStatus, status)) return { error: "Choose a status." };
  const saved = await adminClient().from("part_requests").update({ status }).eq("id", id).select("id");
  if (saved.error) return saveError("updateRequest", saved.error, "The customer already has a newer open request for this part.");
  if (!saved.data.length) return { error: "Request not found." };
  revalidatePath("/admin", "layout");
  return { message: "Saved." };
}
