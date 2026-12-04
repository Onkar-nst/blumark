"use server";

import { appendFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { ACCESS_COOKIE, interests } from "@/data/leads";
import { sendEnquiryEmail } from "@/lib/mailer";

export type LeadState = { ok: boolean; error?: string; values?: Record<string, string> };

const clean = (v: FormDataEntryValue | null, max = 200) => String(v ?? "").trim().slice(0, max);

/**
 * Sends a lead enquiry email via Nodemailer, logs locally in non-serverless dev,
 * and unlocks gated downloads for this visitor.
 */
export async function submitLead(_prev: LeadState, form: FormData): Promise<LeadState> {
  const values = {
    name: clean(form.get("name"), 100),
    email: clean(form.get("email"), 150),
    phone: clean(form.get("phone"), 20),
    company: clean(form.get("company"), 150),
    interest: clean(form.get("interest"), 60),
    source: clean(form.get("source"), 80),
    message: clean(form.get("message"), 2000),
  };

  if (values.name.length < 2) return { ok: false, error: "Please enter your name.", values };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email))
    return { ok: false, error: "Please enter a valid email address.", values };
  if (values.phone.replace(/\D/g, "").length < 10)
    return { ok: false, error: "Please enter a valid phone number.", values };
  if (!(interests as readonly string[]).includes(values.interest))
    return { ok: false, error: "Please choose what you're interested in.", values };

  try {
    await sendEnquiryEmail({
      heading: "New Product / Brochure Enquiry",
      subject: `Enquiry (${values.source || "Website"}): ${values.interest} — ${values.name}`,
      replyToName: values.name,
      replyToEmail: values.email,
      fields: [
        { label: "Name", value: values.name },
        { label: "Email", value: values.email },
        { label: "Phone", value: values.phone },
        { label: "Company", value: values.company },
        { label: "Interested in", value: values.interest },
        { label: "Source page", value: values.source },
      ],
      message: values.message,
    });
  } catch (err) {
    console.error("[submitLead] Failed to send email:", err);
    return {
      ok: false,
      error: "We couldn't send your enquiry right now. Please try again or reach us on WhatsApp.",
      values,
    };
  }

  // Keep local JSONL backup during local development; serverless hosts like Vercel have a read-only FS.
  if (!process.env.VERCEL) {
    try {
      const dir = path.join(process.cwd(), "leads");
      await mkdir(dir, { recursive: true });
      await appendFile(
        path.join(dir, "leads.jsonl"),
        JSON.stringify({ ...values, at: new Date().toISOString() }) + "\n",
      );
    } catch {
      // Non-fatal if filesystem is read-only
    }
  }

  (await cookies()).set(ACCESS_COOKIE, "1", {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    maxAge: 60 * 60 * 24 * 365,
    path: "/",
  });
  refresh();
  return { ok: true };
}
