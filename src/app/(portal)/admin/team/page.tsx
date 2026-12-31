import type { Metadata } from "next";
import PortalPage from "@/components/portal/PortalPage";
import { AddMemberForm, MemberControls } from "@/components/portal/TeamForms";
import { roleLabels, staffRoles } from "@/lib/portal/roles";
import { requireStaff, type Profile } from "@/lib/portal/session";
import { userClient } from "@/lib/portal/supabase";

export const instant = false;
export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const profile = await requireStaff("team.manage");
  const { data: members, error } = await (await userClient())
    .from("profiles")
    .select("id, email, full_name, role, active")
    .in("role", [...staffRoles])
    .order("created_at")
    .overrideTypes<Profile[], { merge: false }>();
  if (error) throw new Error(`Could not load the team: ${error.message}`);
  return (
    <PortalPage profile={profile} title="Team" text="Add team members and choose what each person can do.">
      <AddMemberForm />
      <ul className="mt-6 divide-y divide-line rounded-xl bg-white ring-1 ring-line">
        {members.map((m) => (
          <li key={m.id} className="flex flex-col justify-between gap-4 p-5 lg:flex-row lg:items-center">
            <div className="min-w-0">
              <p className="font-medium text-ink">
                {m.full_name}
                {!m.active && <span className="ml-2 rounded bg-red-50 px-2 py-0.5 text-xs text-red-700">Access off</span>}
              </p>
              <p className="text-sm break-all text-muted">{m.email}</p>
            </div>
            {m.id === profile.id ? (
              <p className="text-sm text-muted">{roleLabels[m.role]} (you)</p>
            ) : (
              <MemberControls id={m.id} name={m.full_name} role={m.role} active={m.active} />
            )}
          </li>
        ))}
      </ul>
    </PortalPage>
  );
}
