"use client";

import { useActionState } from "react";
import { addMember, updateMember, type TeamState } from "@/app/actions/team";
import { roleLabels, roleNotes, staffRoles, type Role } from "@/lib/portal/roles";
import { Field, fieldClass, Notice } from "./form";

const empty: TeamState = {};
const small = "btn-outline !px-3 !py-2 !text-sm disabled:opacity-60";

const options = staffRoles.map((r) => <option key={r} value={r}>{roleLabels[r]}</option>);

export function AddMemberForm() {
  const [state, action, pending] = useActionState(addMember, empty);
  return (
    <form action={action} className="rounded-xl bg-white p-5 ring-1 ring-line sm:p-6">
      <h2 className="text-2xl leading-none text-ink">Add a team member</h2>
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        <Field id="name" label="Full name" maxLength={120} required />
        <Field id="email" label="Email" type="email" required />
        <div>
          <label htmlFor="role" className="mb-1.5 block text-sm font-medium text-ink">Role</label>
          <select id="role" name="role" required defaultValue="" className={fieldClass}>
            <option value="" disabled>Choose a role</option>
            {options}
          </select>
        </div>
      </div>
      <ul className="mt-4 grid gap-1 text-sm text-muted">
        {staffRoles.map((r) => <li key={r}><span className="font-medium text-ink">{roleLabels[r]}:</span> {roleNotes[r]}</li>)}
      </ul>
      <div className="mt-5 grid gap-4">
        <Notice {...state} />
        <button disabled={pending} className="btn-dark justify-self-start disabled:opacity-60">
          {pending ? "Adding…" : "Add and send login email"}
        </button>
      </div>
    </form>
  );
}

export function MemberControls({ id, name, role, active }: { id: string; name: string; role: Role; active: boolean }) {
  const [state, action, pending] = useActionState(updateMember, empty);
  return (
    <form action={action} className="grid gap-2">
      <input type="hidden" name="id" value={id} />
      <div className="flex flex-wrap items-center gap-2">
        {/* key: show the saved role again after React resets the form */}
        <select key={role} name="role" defaultValue={role} aria-label={`Role of ${name}`} className="rounded-md border border-line bg-white px-3 py-2 text-base sm:text-sm">
          {options}
        </select>
        <button name="intent" value="role" disabled={pending} className={small}>Save role</button>
        {active && <button name="intent" value="email" disabled={pending} className={small}>Send login email</button>}
        <button name="intent" value={active ? "off" : "on"} disabled={pending} className={small}>
          {active ? "Turn access off" : "Turn access on"}
        </button>
      </div>
      <Notice {...state} />
    </form>
  );
}
