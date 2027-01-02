/** Dates are plain "2027-01-31" texts, so time zones can't shift them by a day. */
export const today = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date());

export const isDate = (v: string) => /^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v)) && new Date(v).toISOString().startsWith(v);

export const showDate = (v: string) =>
  new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(v));

/** The date this many days after a "2027-01-31" date. */
export const addDays = (v: string, days: number) => new Date(Date.parse(v) + days * 86_400_000).toISOString().slice(0, 10);

/** The last day of the warranty still counts as under warranty. */
export const underWarranty = (until: string | null, now: string) => until !== null && until >= now;
