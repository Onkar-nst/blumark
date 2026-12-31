"use client";

import { useActionState } from "react";
import Link from "next/link";
import { forgotPassword, login, setPassword, type AuthState } from "@/app/actions/auth";
import { Field, Notice } from "./form";

const button = "btn-dark w-full disabled:opacity-60";
const link = "text-sm font-medium text-brand hover:underline";
const empty: AuthState = {};

export function LoginForm() {
  const [state, action, pending] = useActionState(login, empty);
  return (
    <form action={action} className="grid gap-4">
      <Field id="email" label="Email" type="email" autoComplete="username" required defaultValue={state.email} />
      <Field id="password" label="Password" type="password" autoComplete="current-password" required />
      <Notice error={state.error} />
      <button disabled={pending} className={button}>{pending ? "Signing in…" : "Login"}</button>
      <Link href="/forgot-password" className={`${link} text-center`}>Forgot password?</Link>
    </form>
  );
}

export function ForgotForm() {
  const [state, action, pending] = useActionState(forgotPassword, empty);
  if (state.done) {
    return (
      <div className="grid gap-4">
        <Notice message={`If ${state.email} has an account, a link is on its way. Check your spam folder too.`} />
        <Link href="/login" className={link}>Back to login</Link>
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-4">
      <Field id="email" label="Email" type="email" autoComplete="username" required defaultValue={state.email} />
      <Notice error={state.error} />
      <button disabled={pending} className={button}>{pending ? "Sending…" : "Send link"}</button>
      <Link href="/login" className={`${link} text-center`}>Back to login</Link>
    </form>
  );
}

export function SetPasswordForm({ token }: { token: string }) {
  const [state, action, pending] = useActionState(setPassword, empty);
  if (state.done) {
    return (
      <div className="grid gap-4">
        <Notice message="Your password is saved. You can log in now." />
        <Link href="/login" className={button}>Go to login</Link>
      </div>
    );
  }
  return (
    <form action={action} className="grid gap-4">
      <input type="hidden" name="token" value={token} />
      <Field id="password" label="New password (at least 10 characters)" type="password" autoComplete="new-password" minLength={10} required />
      <Field id="confirm" label="Type it again" type="password" autoComplete="new-password" minLength={10} required />
      <Notice error={state.error} />
      <button disabled={pending} className={button}>{pending ? "Saving…" : "Save password"}</button>
      <Link href="/forgot-password" className={`${link} text-center`}>Get a new link</Link>
    </form>
  );
}
