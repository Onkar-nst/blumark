import type { Metadata } from "next";
import AuthCard from "@/components/portal/AuthCard";
import { SetPasswordForm } from "@/components/portal/AuthForms";

export const instant = false;
// The address contains the one-time token, so don't pass it on to other sites.
export const metadata: Metadata = { title: "Set your password", referrer: "no-referrer" };

export default async function SetPasswordPage({ searchParams }: PageProps<"/set-password">) {
  const { token } = await searchParams;
  return (
    <AuthCard title="Set your password" text="Choose a password you don't use anywhere else.">
      <SetPasswordForm token={typeof token === "string" ? token : ""} />
    </AuthCard>
  );
}
