import type { Metadata } from "next";
import { redirect } from "next/navigation";
import AuthCard from "@/components/portal/AuthCard";
import { LoginForm } from "@/components/portal/AuthForms";
import { homeFor } from "@/lib/portal/roles";
import { getProfile } from "@/lib/portal/session";

export const instant = false;
export const metadata: Metadata = { title: "Login" };

export default async function LoginPage() {
  const profile = await getProfile();
  if (profile) redirect(homeFor(profile.role));
  return (
    <AuthCard title="Login" text="For Blumark customers and team members. Your login ID is sent to you by email.">
      <LoginForm />
    </AuthCard>
  );
}
