import "server-only";
import { adminClient } from "./supabase";

export type Product = { id: string; name: string; category: string; active: boolean };
export type StockStatus = "in" | "low" | "out";
export type Part = { id: string; part_no: string; name: string; stock: number; low_at: number; stock_status: StockStatus; active: boolean };

export const requestStatus = { new: "New", in_progress: "In progress", done: "Completed", cancelled: "Cancelled" };
export type RequestStatus = keyof typeof requestStatus;

/** Result rows, or an error that stops the page. */
export async function rows<T>(query: PromiseLike<{ data: unknown; error: { message: string } | null }>): Promise<T> {
  const { data, error } = await query;
  if (error) throw new Error(`Database: ${error.message}`);
  return data as T;
}

export const isId = (value: unknown): value is string =>
  typeof value === "string" && /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(value);

/** Filter matching any of the columns. Characters with a meaning in the filter become "any character". */
export const search = (q: string, columns: string[]) => {
  const text = q.slice(0, 80).replace(/[,()"\\%*:]/g, "_");
  return columns.map((c) => `${c}.ilike.%${text}%`).join(",");
};

/** Longest list shown on one page; search finds the rest. */
export const LIST_MAX = 200;

export const allProducts = () =>
  rows<Product[]>(adminClient().from("products").select("id, name, category, active").order("name"));
