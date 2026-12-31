// Creates the first Super Admin (no password; they set one with "Forgot password" on /login).
// Usage: node --env-file=.env.local scripts/create-super-admin.mjs name@example.com "Full Name"
import { createClient } from "@supabase/supabase-js";

const [email, fullName] = process.argv.slice(2);
if (!email || !fullName) throw new Error('Usage: create-super-admin.mjs email "Full Name"');

const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const existing = await db.from("profiles").select("id").eq("email", email.toLowerCase());
if (existing.error) throw existing.error;
if (existing.data.length) throw new Error("This email already has an account.");

const { data, error } = await db.auth.admin.createUser({ email: email.toLowerCase(), email_confirm: true });
if (error) throw error;
const added = await db
  .from("profiles")
  .insert({ id: data.user.id, email: email.toLowerCase(), full_name: fullName, role: "super_admin" });
if (added.error) {
  await db.auth.admin.deleteUser(data.user.id);
  throw added.error;
}
console.log("Super Admin created. Set the password with 'Forgot password' on /login.");
