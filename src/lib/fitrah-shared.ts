export const FITRAH_CATEGORY_SLUG = "fitrah";
export const DEFAULT_FITRAH_RATE_CENTS = 900;
export const FITRAH_MIN_PEOPLE = 1;
export const FITRAH_MAX_PEOPLE = 500;

export function isFitrahCategory(slug: string) {
  return slug.trim().toLowerCase() === FITRAH_CATEGORY_SLUG;
}

export function fitrahAmountEuros(peopleCount: number, rateCents: number) {
  return Math.round((peopleCount * rateCents) / 100);
}
