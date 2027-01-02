"use client";

import { startTransition, useActionState, useEffect, useRef, type ReactNode } from "react";
import type { FormState } from "@/lib/portal/input";
import { Notice } from "./form";

type Props = {
  action: (prev: FormState, form: FormData) => Promise<FormState>;
  button: string;
  children?: ReactNode;
  className?: string;
  /** Empty the fields after a successful save. For "add" forms. */
  clear?: boolean;
  /** Question to confirm before sending. */
  confirm?: string;
  small?: boolean;
};

/** A form for a server action. Keeps what was typed when the server finds a mistake. */
export default function ActionForm({ action, button, children, className = "grid gap-4", clear, confirm, small }: Props) {
  const [state, dispatch, pending] = useActionState(action, {});
  const ref = useRef<HTMLFormElement>(null);
  useEffect(() => {
    if (clear && state.message) ref.current?.reset();
  }, [clear, state]);
  return (
    <form
      ref={ref}
      action={dispatch}
      className={className}
      onSubmit={(e) => {
        e.preventDefault(); // React would empty the fields after every submit
        if (pending || (confirm && !window.confirm(confirm))) return;
        const data = new FormData(e.currentTarget);
        startTransition(() => dispatch(data));
      }}
    >
      {children}
      <Notice {...state} />
      <button
        disabled={pending}
        className={small ? "btn-outline justify-self-start !px-3 !py-2 !text-sm disabled:opacity-60" : "btn-primary !font-semibold disabled:opacity-60 sm:justify-self-start"}
      >
        {pending ? "Saving…" : button}
      </button>
    </form>
  );
}
