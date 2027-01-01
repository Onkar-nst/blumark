import "server-only";
import { sendLinkEmail } from "@/lib/mailer";
import { siteUrl } from "./config";
import { adminClient } from "./supabase";

/** Emails a one-time link for choosing a password. Used for new accounts and forgotten passwords. */
export async function sendPasswordLink(person: { email: string; full_name: string }, reason: "invite" | "reset") {
  const { data, error } = await adminClient().auth.admin.generateLink({ type: "recovery", email: person.email });
  if (error) throw error;
  const url = `${siteUrl()}/set-password?token=${encodeURIComponent(data.properties.hashed_token)}`;
  const invite = reason === "invite";
  await sendLinkEmail({
    to: person.email,
    name: person.full_name,
    subject: invite ? "Your Blumark Industries login" : "Reset your Blumark Industries password",
    intro: invite
      ? `An account has been created for you. Your login ID is ${person.email}. Choose a password to get started.`
      : "We received a request to reset your password. Choose a new one with the button below.",
    button: invite ? "Set my password" : "Reset my password",
    url,
    note: `This link works once and expires after a short time. If it has expired, get a new one at ${siteUrl()}/forgot-password.${
      invite ? "" : " If you didn't ask for this, you can ignore this email."
    }`,
  });
}
