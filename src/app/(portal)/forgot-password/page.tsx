import type { Metadata } from "next";
import AuthCard from "@/components/portal/AuthCard";
import { ForgotForm } from "@/components/portal/AuthForms";

export const metadata: Metadata = { title: "Forgot password" };

export default function ForgotPasswordPage() {
  return (
    <AuthCard title="Forgot password" text="Enter your email and we'll send you a link to choose a new password.">
      <ForgotForm />
    </AuthCard>
  );
}
