import nodemailer from "nodemailer";
import { site } from "@/data/site";

export type EnquiryEmailPayload = {
  heading: string;
  subject: string;
  replyToName?: string;
  replyToEmail: string;
  fields: Array<{ label: string; value?: string }>;
  message?: string;
};

type MailConfig = {
  host: string;
  port: number;
  secure: boolean;
  user: string;
  pass: string;
  to: string;
};

/**
 * Strips spaces from a pasted 16-character Google App Password (e.g. "abcd efgh ijkl mnop")
 * while leaving regular passwords untouched.
 */
function normalizePassword(raw: string): string {
  const trimmed = raw.trim();
  if (/^[a-z]{4}(?:\s+[a-z]{4}){3}$/i.test(trimmed)) {
    return trimmed.replace(/\s+/g, "");
  }
  return trimmed;
}

export function getMailConfig(): MailConfig {
  const port = Number(process.env.SMTP_PORT || 465);
  const secure = process.env.SMTP_SECURE ? process.env.SMTP_SECURE === "true" : port === 465;
  const user = (
    process.env.SMTP_USER ||
    process.env.GMAIL_USER ||
    process.env.EMAIL_USER ||
    site.email
  ).trim();
  const rawPass =
    process.env.SMTP_PASS ||
    process.env.GMAIL_APP_PASSWORD ||
    process.env.EMAIL_PASS ||
    process.env.APP_PASSWORD ||
    "";
  const to = (process.env.CONTACT_TO_EMAIL || process.env.SMTP_TO || site.email).trim();

  return {
    host: (process.env.SMTP_HOST || "smtp.gmail.com").trim(),
    port,
    secure,
    user,
    pass: normalizePassword(rawPass),
    to,
  };
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function stripHeaderBreaks(text: string): string {
  return text.replace(/[\r\n]+/g, " ").trim();
}

type Mail = { to: string; subject: string; text: string; html: string; replyTo?: string };

async function deliver(mail: Mail): Promise<void> {
  const config = getMailConfig();
  if (!config.pass) {
    throw new Error("MAIL_NOT_CONFIGURED");
  }
  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: { user: config.user, pass: config.pass },
  });
  await transporter.sendMail({ ...mail, from: `"${site.name}" <${config.user}>` });
}

/** Login emails: a short message with one button. */
export async function sendLinkEmail(mail: {
  to: string;
  subject: string;
  name: string;
  intro: string;
  button: string;
  url: string;
  note: string;
}): Promise<void> {
  await deliver({
    to: mail.to,
    subject: mail.subject,
    text: [`Hello ${mail.name},`, "", mail.intro, "", mail.url, "", mail.note, "", site.name].join("\n"),
    html: `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#111827;font-size:15px;line-height:1.6;">
      <p style="margin:0 0 20px;padding-bottom:12px;border-bottom:2px solid #111827;font-weight:700;">${escapeHtml(site.name)}</p>
      <p>Hello ${escapeHtml(mail.name)},</p>
      <p>${escapeHtml(mail.intro)}</p>
      <p style="margin:24px 0;"><a href="${escapeHtml(mail.url)}" style="display:inline-block;background:#0c111d;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:6px;font-weight:600;">${escapeHtml(mail.button)}</a></p>
      <p style="font-size:13px;color:#6b7280;">${escapeHtml(mail.note)}</p>
    </div>`,
  });
}

export async function sendEnquiryEmail(payload: EnquiryEmailPayload): Promise<void> {
  const config = getMailConfig();
  if (!config.pass) {
    throw new Error("MAIL_NOT_CONFIGURED");
  }

  const transporter = nodemailer.createTransport({
    host: config.host,
    port: config.port,
    secure: config.secure,
    auth: {
      user: config.user,
      pass: config.pass,
    },
  });

  const nonEmptyFields = payload.fields.filter((f) => f.value && f.value.trim().length > 0);
  const timestamp = new Date().toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    dateStyle: "medium",
    timeStyle: "short",
  });

  const textLines = [
    payload.heading,
    "=".repeat(payload.heading.length),
    "",
    ...nonEmptyFields.map((f) => `${f.label}: ${f.value!.trim()}`),
  ];

  if (payload.message?.trim()) {
    textLines.push("", "Message:", payload.message.trim());
  }
  textLines.push("", `Received: ${timestamp} IST`);

  const rowsHtml = nonEmptyFields
    .map(
      (f) => `
        <tr>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#6b7280;font-size:14px;width:150px;vertical-align:top;">${escapeHtml(f.label)}</td>
          <td style="padding:8px 12px;border-bottom:1px solid #e5e7eb;color:#111827;font-size:14px;font-weight:500;">${escapeHtml(f.value!.trim())}</td>
        </tr>`,
    )
    .join("");

  const messageHtml = payload.message?.trim()
    ? `
      <div style="margin-top:20px;padding:14px 16px;background:#f9fafb;border:1px solid #e5e7eb;border-radius:6px;">
        <p style="margin:0 0 6px;font-size:12px;font-weight:600;text-transform:uppercase;letter-spacing:0.04em;color:#6b7280;">Message</p>
        <p style="margin:0;font-size:14px;line-height:1.6;color:#111827;white-space:pre-wrap;">${escapeHtml(payload.message.trim())}</p>
      </div>`
    : "";

  const html = `
    <div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:600px;margin:0 auto;padding:24px;color:#111827;">
      <div style="border-bottom:2px solid #111827;padding-bottom:12px;margin-bottom:20px;">
        <p style="margin:0;font-size:12px;text-transform:uppercase;letter-spacing:0.08em;color:#6b7280;">${escapeHtml(site.name)}</p>
        <h2 style="margin:4px 0 0;font-size:20px;color:#111827;">${escapeHtml(payload.heading)}</h2>
      </div>
      <table style="width:100%;border-collapse:collapse;">
        ${rowsHtml}
      </table>
      ${messageHtml}
      <p style="margin:20px 0 0;font-size:12px;color:#9ca3af;">Received ${escapeHtml(timestamp)} IST · Reply directly to respond to ${escapeHtml(payload.replyToEmail)}.</p>
    </div>
  `;

  const cleanReplyEmail = stripHeaderBreaks(payload.replyToEmail);
  const cleanReplyName = payload.replyToName ? stripHeaderBreaks(payload.replyToName) : "";

  await transporter.sendMail({
    from: `"${site.name} Website" <${config.user}>`,
    to: config.to,
    replyTo: cleanReplyName ? `"${cleanReplyName.replace(/"/g, "")}" <${cleanReplyEmail}>` : cleanReplyEmail,
    subject: stripHeaderBreaks(payload.subject),
    text: textLines.join("\n"),
    html,
  });
}
