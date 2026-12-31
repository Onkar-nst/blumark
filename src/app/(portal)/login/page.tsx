import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/portal/AuthForms";
import LoginScreen from "@/components/portal/LoginScreen";
import { homeFor } from "@/lib/portal/roles";
import { getProfile } from "@/lib/portal/session";

export const instant = false;
export const metadata: Metadata = { title: "Login" };

export default async function LoginPage() {
  const profile = await getProfile();
  if (profile) redirect(homeFor(profile.role));
  return (
    <LoginScreen>
      <LoginForm />
    </LoginScreen>
  );
}
