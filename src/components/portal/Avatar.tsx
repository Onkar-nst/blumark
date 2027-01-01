/** Initials of a person, e.g. "Blumark Admin" -> BA. */
export default function Avatar({ name, className = "" }: { name: string; className?: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]).join("").toUpperCase();
  return (
    <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-full text-sm font-semibold ${className}`}>
      {initials}
    </span>
  );
}
