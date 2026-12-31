import type { ReactNode } from "react";
import type { Profile } from "@/lib/portal/session";
import Avatar from "./Avatar";

/** One person in the Team or Customers list, with their controls on the right. */
export default function PersonRow({ person, children }: { person: Profile; children?: ReactNode }) {
  return (
    <li className="flex flex-col justify-between gap-4 p-5 xl:flex-row xl:items-center">
      <div className="flex min-w-0 items-center gap-3.5">
        <Avatar name={person.full_name} className={person.active ? "bg-navy-900 text-white" : "bg-soft text-muted"} />
        <div className="min-w-0">
          <p className="font-medium text-ink">
            {person.full_name}
            {!person.active && <span className="ml-2 rounded bg-red-50 px-2 py-0.5 text-xs text-red-700">Access off</span>}
          </p>
          <p className="text-sm break-all text-muted">{person.email}</p>
        </div>
      </div>
      {children}
    </li>
  );
}
