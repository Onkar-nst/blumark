// Sample machines, parts, sales and requests for the three demo customers.
// Add:    node --env-file=.env.local scripts/demo-data.mjs add
// Remove: node --env-file=.env.local scripts/demo-data.mjs remove   (also deletes the demo customers' data, not their logins)
import { createClient } from "@supabase/supabase-js";

const mode = process.argv[2];
if (mode !== "add" && mode !== "remove") throw new Error("Usage: demo-data.mjs add|remove");
const db = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.SUPABASE_SECRET_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
});
const must = ({ data, error }) => {
  if (error) throw new Error(error.message);
  return data;
};
const day = (n) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);

const machines = {
  diesel: ["Diesel Forklift 3 Ton", "Forklift"],
  lithium: ["Lithium Forklift 5 Ton", "Forklift"],
  stacker: ["Electric Stacker 1.5 Ton", "Stacker"],
  pallet: ["Hand Pallet Truck 2.5 Ton", "Pallet truck"],
};
// number, name, stock received, used, low at, fits
const parts = [
  ["DEMO-OF-01", "Engine oil filter", 20, 6, 5, ["diesel"]],
  ["DEMO-AF-02", "Air filter", 8, 5, 4, ["diesel"]],
  ["DEMO-HS-03", "Hydraulic seal kit", 6, 6, 2, ["diesel", "lithium", "stacker"]],
  ["DEMO-BP-04", "Brake pad set", 12, 2, 3, ["diesel", "lithium"]],
  ["DEMO-LB-05", "Lithium battery charger", 3, 1, 2, ["lithium", "stacker"]],
  ["DEMO-PW-06", "Polyurethane load wheel", 40, 10, 10, ["pallet", "stacker"]],
  ["DEMO-HP-07", "Hydraulic pump", 4, 0, 1, ["pallet"]],
];
// serial, demo customer, machine, sold (days from today), warranty ends (days from today, null = none)
const sales = [
  ["DEMO-DF-1001", 1, "diesel", -330, 35],
  ["DEMO-DF-1002", 1, "diesel", -60, 305],
  ["DEMO-PT-4001", 1, "pallet", -500, -135],
  ["DEMO-LF-2001", 2, "lithium", -120, 610],
  ["DEMO-ST-3001", 2, "stacker", -350, 15],
  ["DEMO-PT-4002", 3, "pallet", -20, null],
  ["DEMO-ST-3002", 3, "stacker", -200, 165],
];
// serial, part, quantity, status, note
const requests = [
  ["DEMO-DF-1001", "DEMO-OF-01", 2, "new", "Needed for the monthly service."],
  ["DEMO-ST-3001", "DEMO-HS-03", 1, "new", "Oil is leaking from the mast. Please call us."],
  ["DEMO-DF-1002", "DEMO-BP-04", 1, "in_progress", ""],
  ["DEMO-PT-4002", "DEMO-PW-06", 4, "done", ""],
  ["DEMO-LF-2001", "DEMO-LB-05", 1, "cancelled", "Ordered by mistake."],
];

async function remove() {
  must(await db.from("sold_machines").delete().like("serial_no", "DEMO-%"));
  must(await db.from("parts").delete().like("part_no", "DEMO-%")); // also removes their history and requests
  for (const [name] of Object.values(machines)) {
    const { error } = await db.from("products").delete().eq("name", name);
    if (error) console.log(`Kept "${name}": it is used by a sale that is not demo data.`);
  }
}

async function add() {
  const people = must(await db.from("profiles").select("id, email, role"));
  const customer = (n) => people.find((p) => p.email === `blumark.website+demo${n}@gmail.com`)?.id;
  const admin = people.find((p) => p.role === "super_admin").id;
  if (![1, 2, 3].every(customer)) throw new Error("The three demo customers are missing.");
  const taken = must(await db.from("products").select("name").in("name", Object.values(machines).map(([n]) => n)));
  if (taken.length) throw new Error("Demo data is already there. Run remove first.");

  const product = {};
  for (const [key, [name, category]] of Object.entries(machines)) {
    product[key] = must(await db.from("products").insert({ name, category }).select("id").single()).id;
  }
  const part = {};
  for (const [part_no, name, received, used, low_at, fits] of parts) {
    const id = (part[part_no] = must(await db.from("parts").insert({ part_no, name, low_at }).select("id").single()).id);
    const move = async (p_change, p_reason, p_note) =>
      must(await db.rpc("move_stock", { p_part: id, p_change, p_reason, p_note, p_by: admin }));
    await move(received, "opening", "");
    if (used) await move(-used, "used", "Demo service jobs");
    must(await db.rpc("set_part_products", { p_part: id, p_products: fits.map((f) => product[f]) }));
  }
  const sold = {};
  for (const [serial_no, who, machine, from, until] of sales) {
    sold[serial_no] = must(
      await db
        .from("sold_machines")
        .insert({ serial_no, customer_id: customer(who), product_id: product[machine], sold_on: day(from), warranty_until: until === null ? null : day(until) })
        .select("id, customer_id")
        .single(),
    );
  }
  for (const [serial, part_no, quantity, status, note] of requests) {
    const { id, customer_id } = sold[serial];
    must(await db.from("part_requests").insert({ customer_id, sold_machine_id: id, part_id: part[part_no], quantity, status, note }));
  }
}

if (mode === "remove") await remove();
else
  await add().catch(async (err) => {
    if (!/already there|missing/.test(err.message)) await remove(); // don't leave half of it behind
    throw err;
  });
for (const t of ["products", "parts", "sold_machines", "part_requests"]) {
  console.log(t, (await db.from(t).select("*", { count: "exact", head: true })).count);
}
