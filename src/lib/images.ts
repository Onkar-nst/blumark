/**
 * Whether next/image should load `src` straight from its host instead of through our image optimizer.
 *
 * Google Drive photos must go through the optimizer: Google rate-limits browsers that load them
 * directly (HTTP 429), which shows as broken images. The optimizer fetches, shrinks and caches them.
 * Other external hosts aren't listed in next.config.ts `images.remotePatterns`, so they load directly.
 */
export function skipOptimizer(src: string): boolean {
  return src.startsWith("http") && !src.startsWith("https://lh3.googleusercontent.com/");
}
