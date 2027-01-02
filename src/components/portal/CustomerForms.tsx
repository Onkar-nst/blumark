"use client";

import { useActionState } from "react";
import { updateCustomer } from "@/app/actions/customers";
import type { FormState } from "@/lib/portal/input";
import { Notice } from "./form";

const empty: FormState = {};
const small = "btn-outline !px-3 !py-2 !text-sm disabled:opacity-60";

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
