"use server";

import { sendEnquiryEmail } from "@/lib/mailer";

export type ContactPayload = {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  product: string;
  message: string;
};

export type ContactResult = {
  ok: boolean;
  error?: string;
};

const clean = (v: unknown, max = 200) => String(v ?? "").trim().slice(0, max);

export async function submitContact(input: ContactPayload): Promise<ContactResult> {
  const firstName = clean(input.firstName, 80);
  const lastName = clean(input.lastName, 80);
  const email = clean(input.email, 150);
  const phone = clean(input.phone, 30);
  const product = clean(input.product, 150);
  const message = clean(input.message, 3000);

  if (firstName.length < 1) {
    return { ok: false, error: "Please enter your first name." };
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return { ok: false, error: "Please enter a valid email address." };
  }

  const fullName = `${firstName} ${lastName}`.trim();

  try {
    await sendEnquiryEmail({
      heading: "New Contact Form Enquiry",
      subject: `Enquiry${product ? `: ${product}` : ""} from ${fullName}`,
      replyToName: fullName,
      replyToEmail: email,
      fields: [
        { label: "Name", value: fullName },
        { label: "Email", value: email },
        { label: "Phone", value: phone },
        { label: "Product", value: product },
      ],
      message,
    });
    return { ok: true };
  } catch (err) {
    console.error("[submitContact] Failed to send email:", err);
    return {
      ok: false,
      error: "We couldn't send your message right now. Please try again or reach us on WhatsApp.",
    };
  }
}
