"use client";

import { useActionState } from "react";
import { addCustomer, updateCustomer } from "@/app/actions/customers";
import type { FormState } from "@/lib/portal/accounts";
import { Field, Notice } from "./form";

const empty: FormState = {};
const small = "btn-outline !px-3 !py-2 !text-sm disabled:opacity-60";

export function AddCustomerForm() {
  const [state, action, pending] = useActionState(addCustomer, empty);
  return (
    <form action={action} className="mb-6 rounded-xl bg-white p-5 ring-1 ring-line sm:p-6">
      <h2 className="text-2xl leading-none text-ink">Add a customer</h2>
      <div className="mt-5 grid gap-4 md:grid-cols-2">
        <Field id="name" label="Customer or company name" maxLength={120} required />
        <Field id="email" label="Email" type="email" required />
      </div>
      <div className="mt-5 grid gap-4">
        <Notice {...state} />
        <button disabled={pending} className="btn-primary !font-semibold disabled:opacity-60 sm:justify-self-start">
          {pending ? "Adding…" : "Add and send login email"}
        </button>
      </div>
    </form>
  );
}

export function CustomerControls({ id, active }: { id: string; active: boolean }) {
  const [state, action, pending] = useActionState(updateCustomer, empty);
  return (
    <form action={action} className="grid gap-2">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap items-center gap-2">
        {active && <button name="intent" value="email" disabled={pending} className={small}>Send login email</button>}
        <button name="intent" value={active ? "off" : "on"} disabled={pending} className={small}>
          {active ? "Turn access off" : "Turn access on"}
        </button>
      </div>
      <Notice {...state} />
    </form>
  );
}
