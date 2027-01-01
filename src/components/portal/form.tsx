import type { InputHTMLAttributes } from "react";

// 16px text on phones stops iOS Safari from zooming in when a field is tapped.
export const fieldClass =
  "w-full rounded-md border border-line bg-white px-3.5 py-3 text-base text-ink outline-none focus:border-ink focus:ring-2 focus:ring-ink/10 sm:py-2.5 sm:text-[15px]";

export function Field({ label, id, ...props }: { label: string; id: string } & InputHTMLAttributes<HTMLInputElement>) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">{label}</label>
      <input id={id} name={id} className={fieldClass} {...props} />
    </div>
  );
}

export function Notice({ error, message }: { error?: string; message?: string }) {
  if (error) return <p role="alert" className="rounded-md bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>;
  if (message) return <p role="status" className="rounded-md bg-green-50 px-3 py-2 text-sm text-green-800">{message}</p>;
  return null;
}
