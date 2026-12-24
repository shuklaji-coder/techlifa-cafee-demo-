export const RESERVED_CAFE_SLUGS = new Set([
  "api",
  "kitchen",
  "admin",
  "offline",
  "master",
  "studio",
  "login",
  "auth",
]);

export function normalizeCafeSlug(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
}

export function isValidCafeSlug(slug: string): boolean {
  if (!slug || slug.includes(".")) return false;
  return !RESERVED_CAFE_SLUGS.has(slug);
}
