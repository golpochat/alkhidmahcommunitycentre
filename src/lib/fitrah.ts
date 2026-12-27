import "server-only";

import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import {
  DEFAULT_FITRAH_RATE_CENTS,
  FITRAH_MAX_PEOPLE,
  FITRAH_MIN_PEOPLE,
  isFitrahCategory,
} from "@/lib/fitrah-shared";
import { getDisplayDateTime } from "@/lib/display-timezone";
import { SETTING_KEYS } from "@/lib/settings";

export {
  DEFAULT_FITRAH_RATE_CENTS,
  FITRAH_CATEGORY_SLUG,
  FITRAH_MAX_PEOPLE,
  FITRAH_MIN_PEOPLE,
  isFitrahCategory,
} from "@/lib/fitrah-shared";

export const FITRAH_MIN_RATE_CENTS = 100;
export const FITRAH_MAX_RATE_CENTS = 100_000;
export const FITRAH_MIN_YEAR = 2000;
export const FITRAH_MAX_YEAR = 2100;

const FITRAH_RATE_SELECT = {
  id: true,
  year: true,
  rateCents: true,
  createdAt: true,
} as const;

export function getCurrentFitrahYear(now: Date = new Date()) {
  return getDisplayDateTime(now).year;
}

export function normalizeFitrahRateCents(value: unknown) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed)) {
    return DEFAULT_FITRAH_RATE_CENTS;
  }

  const cents = Math.round(parsed);
  if (cents < FITRAH_MIN_RATE_CENTS || cents > FITRAH_MAX_RATE_CENTS) {
    return DEFAULT_FITRAH_RATE_CENTS;
  }

  return cents;
}

export function parseFitrahRateEuros(value: unknown) {
  const euros = Number(value);
  if (!Number.isFinite(euros)) {
    throw new Error("Enter a valid Fitrah rate");
  }

  const cents = Math.round(euros * 100);
  if (cents < FITRAH_MIN_RATE_CENTS || cents > FITRAH_MAX_RATE_CENTS) {
    throw new Error("Fitrah rate must be between €1 and €1,000");
  }
  if (cents % 100 !== 0) {
    throw new Error("Fitrah rate must be a whole euro amount");
  }

  return cents;
}

export function parseFitrahYear(value: unknown) {
  const year = Number(value);
  if (!Number.isInteger(year) || year < FITRAH_MIN_YEAR || year > FITRAH_MAX_YEAR) {
    throw new Error("Enter a valid year");
  }
  return year;
}

export function fitrahAmountEuros(peopleCount: number, rateCents: number) {
  const totalCents = peopleCount * rateCents;
  if (totalCents % 100 !== 0) {
    throw new Error("Fitrah total must be a whole euro amount");
  }
  return totalCents / 100;
}

function isUniqueYearError(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError && error.code === "P2002"
  );
}

async function getSettingFitrahRateCents() {
  const row = await db.setting.findUnique({
    where: { key: SETTING_KEYS.fitrahRateCents },
    select: { value: true },
  });

  return normalizeFitrahRateCents(row?.value ?? DEFAULT_FITRAH_RATE_CENTS);
}

async function resolveCheckoutFitrahRateCents() {
  const currentYear = getCurrentFitrahYear();
  const current = await db.fitrahRateHistory.findUnique({
    where: { year: currentYear },
    select: { rateCents: true },
  });
  if (current) {
    return current.rateCents;
  }

  const previous = await db.fitrahRateHistory.findFirst({
    where: { year: { lt: currentYear } },
    orderBy: { year: "desc" },
    select: { rateCents: true },
  });
  if (previous) {
    return previous.rateCents;
  }

  return getSettingFitrahRateCents();
}

async function syncCurrentFitrahRateSetting() {
  const rateCents = await resolveCheckoutFitrahRateCents();
  await db.setting.upsert({
    where: { key: SETTING_KEYS.fitrahRateCents },
    update: { value: String(rateCents) },
    create: { key: SETTING_KEYS.fitrahRateCents, value: String(rateCents) },
  });
  return rateCents;
}

async function ensureFitrahRatesSeeded() {
  const count = await db.fitrahRateHistory.count();
  if (count > 0) {
    return;
  }

  const rateCents = await getSettingFitrahRateCents();
  await db.fitrahRateHistory.create({
    data: {
      year: getCurrentFitrahYear(),
      rateCents,
    },
  });
}

export async function getFitrahRateCents() {
  await ensureFitrahRatesSeeded();
  return resolveCheckoutFitrahRateCents();
}

export async function listFitrahRates() {
  await ensureFitrahRatesSeeded();
  return db.fitrahRateHistory.findMany({
    orderBy: { year: "desc" },
    select: FITRAH_RATE_SELECT,
  });
}

export async function addFitrahRate(year: number, rateCents: number) {
  const parsedYear = parseFitrahYear(year);
  const normalized = normalizeFitrahRateCents(rateCents);
  if (normalized !== rateCents) {
    throw new Error("Invalid Fitrah rate");
  }

  const existing = await db.fitrahRateHistory.findUnique({
    where: { year: parsedYear },
    select: { id: true },
  });
  if (existing) {
    throw new Error("A Fitrah rate already exists for this year");
  }

  try {
    const created = await db.fitrahRateHistory.create({
      data: {
        year: parsedYear,
        rateCents: normalized,
      },
      select: FITRAH_RATE_SELECT,
    });
    await syncCurrentFitrahRateSetting();
    return created;
  } catch (error) {
    if (isUniqueYearError(error)) {
      throw new Error("A Fitrah rate already exists for this year");
    }
    throw error;
  }
}

export async function updateFitrahRate(
  id: string,
  year: number,
  rateCents: number,
) {
  const parsedYear = parseFitrahYear(year);
  const normalized = normalizeFitrahRateCents(rateCents);
  if (normalized !== rateCents) {
    throw new Error("Invalid Fitrah rate");
  }

  const existing = await db.fitrahRateHistory.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    throw new Error("Fitrah rate not found");
  }

  const yearOwner = await db.fitrahRateHistory.findUnique({
    where: { year: parsedYear },
    select: { id: true },
  });
  if (yearOwner && yearOwner.id !== id) {
    throw new Error("A Fitrah rate already exists for this year");
  }

  try {
    const updated = await db.fitrahRateHistory.update({
      where: { id },
      data: {
        year: parsedYear,
        rateCents: normalized,
      },
      select: FITRAH_RATE_SELECT,
    });
    await syncCurrentFitrahRateSetting();
    return updated;
  } catch (error) {
    if (isUniqueYearError(error)) {
      throw new Error("A Fitrah rate already exists for this year");
    }
    throw error;
  }
}

export async function deleteFitrahRate(id: string) {
  const existing = await db.fitrahRateHistory.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    throw new Error("Fitrah rate not found");
  }

  await db.fitrahRateHistory.delete({ where: { id } });
  await syncCurrentFitrahRateSetting();
}

export async function resolveFitrahCheckout(input: {
  category: string;
  amount: number;
  fitrahPeopleCount?: number | null;
}) {
  if (!isFitrahCategory(input.category)) {
    return {
      amount: input.amount,
      fitrahPeopleCount: null,
      fitrahRateCents: null,
    };
  }

  const peopleCount = Number(input.fitrahPeopleCount);
  if (
    !Number.isInteger(peopleCount) ||
    peopleCount < FITRAH_MIN_PEOPLE ||
    peopleCount > FITRAH_MAX_PEOPLE
  ) {
    throw new Error("Enter how many people you are paying Fitrah for");
  }

  const rateCents = await getFitrahRateCents();
  const amount = fitrahAmountEuros(peopleCount, rateCents);

  return {
    amount,
    fitrahPeopleCount: peopleCount,
    fitrahRateCents: rateCents,
  };
}
