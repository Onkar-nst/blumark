export const staffRoles = ["super_admin", "sales", "inventory", "viewer"] as const;
export type StaffRole = (typeof staffRoles)[number];
export type Role = StaffRole | "customer";

export const roleLabels: Record<Role, string> = {
  super_admin: "Super Admin",
  sales: "Sales",
  inventory: "Inventory",
  viewer: "Viewer",
  customer: "Customer",
};

export const roleNotes: Record<StaffRole, string> = {
  super_admin: "Everything, including team members and roles",
  sales: "Customers, their logins, sold machines and warranty",
  inventory: "Spare parts, stock and which products they fit",
  viewer: "Can look at everything except the team, can't change anything",
};

const permissions = {
  "team.manage": ["super_admin"],
  "customers.view": ["super_admin", "sales", "viewer"],
  "customers.manage": ["super_admin", "sales"],
  "inventory.view": ["super_admin", "inventory", "viewer"],
  "inventory.manage": ["super_admin", "inventory"],
  "requests.view": ["super_admin", "sales", "inventory", "viewer"],
  "requests.manage": ["super_admin", "sales", "inventory"],
} satisfies Record<string, Role[]>;
export type Permission = keyof typeof permissions;

export const can = (role: Role, permission: Permission) => (permissions[permission] as Role[]).includes(role);
export const isStaffRole = (value: unknown): value is StaffRole => staffRoles.includes(value as StaffRole);
export const homeFor = (role: Role) => (role === "customer" ? "/account" : "/admin");
