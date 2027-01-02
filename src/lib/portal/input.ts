export type FormState = { error?: string; message?: string };

export const text = (form: FormData, key: string, max: number) => String(form.get(key) ?? "").trim().slice(0, max);

/** A whole number of 0 or more, or null. */
export function wholeNumber(form: FormData, key: string): number | null {
  const v = text(form, key, 20);
  return /^\d{1,7}$/.test(v) ? Number(v) : null;
}

/** Message for a failed save. `duplicate` is shown when the value must be unique. */
export function saveError(where: string, error: { code?: string; message: string }, duplicate: string): FormState {
  if (error.code === "23505") return { error: duplicate };
  console.error(`[${where}]`, error.message);
  return { error: "This could not be saved. Please try again." };
}
