import type { Product, Spec } from "@/data/products";

/** Sheet `model_group`s shown as ONE card on the Products page. Their product pages stay separate. */
const SINGLE_CARD_GROUPS: Record<string, string> = {
  "pallet-hand": "Hand Pallet Truck",
};

const unique = <T,>(items: T[]) => [...new Set(items)];

/** ["2,000 kg", "5,000 kg"] → "2,000 – 5,000 kg"; ["1150 / 1220 mm", "1220 mm"] → "1150 – 1220 mm". */
function toRange(values: string[]): string {
  const all = unique(values);
  const parsed = all.map((v) => v.match(/^(\d[\d.,]*(?:\s*\/\s*\d[\d.,]*)*)\s*([^\d/]*)$/));
  const units = unique(parsed.map((m) => m?.[2].trim()));
  // Not plain numbers in one unit: list the different values instead.
  if (parsed.some((m) => !m) || units.length > 1) return all.join(" / ");

  const num = (s: string) => Number(s.replace(/,/g, ""));
  const numbers = parsed.flatMap((m) => m![1].split("/").map((s) => s.trim())).sort((a, b) => num(a) - num(b));
  const min = numbers[0];
  const max = numbers[numbers.length - 1];
  return `${num(min) === num(max) ? min : `${min} – ${max}`} ${units[0]}`.trim();
}

function mergeSpecs(rows: Spec[]): Spec[] {
  return unique(rows.map((s) => s.label)).map((label) => ({
    label,
    value: toRange(rows.filter((s) => s.label === label).map((s) => s.value)),
  }));
}

/** "2.0 T · Hand pallet" + "5.0 T · Hand pallet" → "2.0 – 5.0 T · Hand pallet" */
function mergeTypes(types: string[]): string {
  const parts = types.map((t) => t.split(" · "));
  if (parts.some((p) => p.length !== parts[0].length)) return unique(types).join(" / ");
  return parts[0].map((_, i) => toRange(parts.map((p) => p[i]))).join(" · ");
}

/**
 * Products as displayed on the Products page: each single-card group becomes one card with
 * smallest-to-largest ranges. The card opens the group's first model, where "Choose model" lists the rest.
 */
export function listingProducts(products: Product[]): Product[] {
  return products.flatMap((p) => {
    const name = p.modelGroup ? SINGLE_CARD_GROUPS[p.modelGroup] : undefined;
    if (!name) return [p];
    const group = products.filter((x) => x.modelGroup === p.modelGroup && x.category === p.category);
    if (group[0] !== p) return [];
    return [
      {
        ...p,
        name,
        type: mergeTypes(group.map((x) => x.type)),
        highlights: mergeSpecs(group.flatMap((x) => x.highlights)).slice(0, 2),
        modelCount: group.length,
      },
    ];
  });
}
