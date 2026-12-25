import "server-only";

import { Prisma } from "@prisma/client";
import { format } from "date-fns";
import { db } from "@/lib/db";
import {
  defaultAdhanConfig,
  hasAdhanOverrides,
  parseDailyAdhanConfig,
  type DailyAdhanConfig,
} from "@/lib/prayer-adhan";
import {
  DAILY_PRAYER_KEYS,
  defaultIqamaConfig,
  parseDailyIqamaConfig,
  type DailyIqamaConfig,
} from "@/lib/prayer-iqama";

export const MOSQUE_PRAYER_CONFIG_ID = "default";

const configInclude = {
  jumuahSlots: { orderBy: { index: "asc" as const } },
  eidSlots: { orderBy: [{ eidType: "asc" as const }, { index: "asc" as const }] },
};

export type MosquePrayerConfigWithRelations = Prisma.MosquePrayerConfigGetPayload<{
  include: typeof configInclude;
}>;

export type MosqueEidType = "FITR" | "ADHA";

export interface MosqueEidSettingsRecord {
  date: string | null;
  live: boolean;
  prayers: Array<{ index: number; time: string }>;
}

export interface MosquePrayerConfigRecord {
  id: string;
  adhanConfig: DailyAdhanConfig;
  iqamaConfig: DailyIqamaConfig;
  eidType: MosqueEidType | null;
  eidDate: string | null;
  eidPrayers: Array<{ index: number; time: string }>;
  eids: Record<MosqueEidType, MosqueEidSettingsRecord>;
  jumuah: Array<{
    id?: string;
    index: number;
    adhan: string | null;
    iqama: string | null;
  }>;
}

function formatDateKey(value: Date | null | undefined) {
  return value ? format(value, "yyyy-MM-dd") : null;
}

function prayersForEidType(
  config: MosquePrayerConfigWithRelations,
  eidType: MosqueEidType,
) {
  const typedSlots = config.eidSlots.filter((slot) => slot.eidType === eidType);
  const slots =
    typedSlots.length > 0
      ? typedSlots
      : config.eidType === eidType
        ? config.eidSlots
        : [];

  return slots.map((slot) => ({
    index: slot.index,
    time: slot.time || "",
  }));
}

export function getMosqueEidSettings(
  config: MosquePrayerConfigWithRelations,
  eidType: MosqueEidType,
): MosqueEidSettingsRecord {
  if (eidType === "FITR") {
    const date = formatDateKey(config.eidFitrDate) ??
      (config.eidType === "FITR" ? formatDateKey(config.eidDate) : null);
    return {
      date,
      live: config.eidFitrLive || (config.eidType === "FITR" && Boolean(date) && !config.eidFitrDate),
      prayers: prayersForEidType(config, "FITR"),
    };
  }

  const date = formatDateKey(config.eidAdhaDate) ??
    (config.eidType === "ADHA" ? formatDateKey(config.eidDate) : null);
  return {
    date,
    live: config.eidAdhaLive || (config.eidType === "ADHA" && Boolean(date) && !config.eidAdhaDate),
    prayers: prayersForEidType(config, "ADHA"),
  };
}

export function getPublishedMosqueEid(
  config: MosquePrayerConfigWithRelations | null,
): (MosqueEidSettingsRecord & { type: MosqueEidType }) | null {
  if (!config) return null;

  const liveEids = (["FITR", "ADHA"] as const)
    .map((type) => ({ type, ...getMosqueEidSettings(config, type) }))
    .filter(
      (eid) =>
        eid.live &&
        eid.date &&
        eid.prayers.some((prayer) => Boolean(prayer.time)),
    );

  if (liveEids.length === 1) return liveEids[0];
  if (liveEids.length > 1) {
    return liveEids.slice().sort((a, b) => (a.date ?? "").localeCompare(b.date ?? ""))[0];
  }

  if (
    (config.eidType === "FITR" || config.eidType === "ADHA") &&
    config.eidDate &&
    !config.eidFitrDate &&
    !config.eidAdhaDate
  ) {
    const prayers = prayersForEidType(config, config.eidType);
    if (!prayers.some((prayer) => Boolean(prayer.time))) return null;
    return {
      type: config.eidType,
      date: formatDateKey(config.eidDate),
      live: true,
      prayers,
    };
  }

  return null;
}

function mergeConfigJson<T extends Record<string, unknown>>(
  defaults: T,
  stored: Partial<T> | null | undefined,
): T {
  return { ...defaults, ...(stored ?? {}) };
}

export function hasSavedDailyPrayerRules(
  config: MosquePrayerConfigWithRelations | null | undefined,
) {
  if (!config) return false;

  const adhan = parseDailyAdhanConfig(config.dailyAdhanConfig);
  if (adhan && hasAdhanOverrides(adhan)) return true;

  const iqama = parseDailyIqamaConfig(config.dailyIqamaConfig);
  if (!iqama) return false;

  return DAILY_PRAYER_KEYS.some((key) => Boolean(iqama[key]));
}

export function serializeMosquePrayerConfig(
  config: MosquePrayerConfigWithRelations | null,
): MosquePrayerConfigRecord | null {
  if (!config) return null;

  const adhanConfig = mergeConfigJson(
    defaultAdhanConfig(),
    parseDailyAdhanConfig(config.dailyAdhanConfig) ?? undefined,
  );
  const iqamaConfig = mergeConfigJson(
    defaultIqamaConfig(),
    parseDailyIqamaConfig(config.dailyIqamaConfig) ?? undefined,
  );

  const published = getPublishedMosqueEid(config);
  const eids = {
    FITR: getMosqueEidSettings(config, "FITR"),
    ADHA: getMosqueEidSettings(config, "ADHA"),
  };

  return {
    id: config.id,
    adhanConfig,
    iqamaConfig,
    eidType: published?.type ?? null,
    eidDate: published?.date ?? null,
    eidPrayers: published?.prayers ?? [],
    eids,
    jumuah: config.jumuahSlots.map((slot) => ({
      id: slot.id,
      index: slot.index,
      adhan: slot.adhan,
      iqama: slot.iqama,
    })),
  };
}

export async function getMosquePrayerConfig(): Promise<MosquePrayerConfigWithRelations | null> {
  return db.mosquePrayerConfig.findUnique({
    where: { id: MOSQUE_PRAYER_CONFIG_ID },
    include: configInclude,
  });
}

async function ensureMosquePrayerConfig(): Promise<MosquePrayerConfigWithRelations> {
  return db.mosquePrayerConfig.upsert({
    where: { id: MOSQUE_PRAYER_CONFIG_ID },
    create: { id: MOSQUE_PRAYER_CONFIG_ID },
    update: {},
    include: configInclude,
  });
}

export async function saveMosqueDailyConfig(input: {
  adhanConfig?: DailyAdhanConfig;
  iqamaConfig?: DailyIqamaConfig;
}) {
  await db.mosquePrayerConfig.upsert({
    where: { id: MOSQUE_PRAYER_CONFIG_ID },
    create: {
      id: MOSQUE_PRAYER_CONFIG_ID,
      dailyAdhanConfig: (input.adhanConfig ?? Prisma.DbNull) as Prisma.InputJsonValue,
      dailyIqamaConfig: (input.iqamaConfig ?? Prisma.DbNull) as Prisma.InputJsonValue,
    },
    update: {
      dailyAdhanConfig: (input.adhanConfig ?? Prisma.DbNull) as Prisma.InputJsonValue,
      dailyIqamaConfig: (input.iqamaConfig ?? Prisma.DbNull) as Prisma.InputJsonValue,
    },
  });

  return getMosquePrayerConfig();
}

export async function saveMosqueJumuahSlots(
  slots: Array<{ index: number; adhan?: string | null; iqama?: string | null }>,
) {
  const config = await ensureMosquePrayerConfig();

  await db.$transaction([
    db.mosqueJumuahSlot.deleteMany({
      where: { mosquePrayerConfigId: config.id },
    }),
    ...(slots.length
      ? [
          db.mosqueJumuahSlot.createMany({
            data: slots.map((slot) => ({
              mosquePrayerConfigId: config.id,
              index: slot.index,
              adhan: slot.adhan ?? null,
              iqama: slot.iqama ?? slot.adhan ?? null,
            })),
          }),
        ]
      : []),
  ]);

  return getMosquePrayerConfig();
}

export async function saveMosqueEidConfig(input: {
  eidType: MosqueEidType;
  eidDate: string;
  eidPrayers?: Array<{ index: number; time?: string | null }>;
  live?: boolean;
}) {
  const config = await ensureMosquePrayerConfig();
  const eidDate = new Date(`${input.eidDate}T00:00:00.000Z`);
  const current = getMosqueEidSettings(config, input.eidType);
  const live = input.live ?? current.live;
  const otherType: MosqueEidType = input.eidType === "FITR" ? "ADHA" : "FITR";
  const other = getMosqueEidSettings(config, otherType);
  const otherLive = live ? false : other.live;

  await db.mosquePrayerConfig.update({
    where: { id: config.id },
    data: {
      ...(input.eidType === "FITR"
        ? { eidFitrDate: eidDate, eidFitrLive: live }
        : { eidAdhaDate: eidDate, eidAdhaLive: live }),
      ...(live
        ? input.eidType === "FITR"
          ? { eidAdhaLive: false }
          : { eidFitrLive: false }
        : {}),
      eidType: live ? input.eidType : otherLive ? otherType : null,
      eidDate: live
        ? eidDate
        : otherLive && other.date
          ? new Date(`${other.date}T00:00:00.000Z`)
          : null,
    },
  });

  await db.mosqueEidSlot.deleteMany({
    where: {
      mosquePrayerConfigId: config.id,
      eidType: input.eidType,
    },
  });

  const prayers = input.eidPrayers?.filter((item) => item.time?.trim()) ?? [];
  if (prayers.length) {
    await db.mosqueEidSlot.createMany({
      data: prayers.map((item) => ({
        mosquePrayerConfigId: config.id,
        eidType: input.eidType,
        index: item.index,
        time: item.time ?? null,
      })),
    });
  }

  return getMosquePrayerConfig();
}

export async function setMosqueEidLive(eidType: MosqueEidType, live: boolean) {
  const config = await ensureMosquePrayerConfig();
  const current = getMosqueEidSettings(config, eidType);

  if (live) {
    if (!current.date) {
      throw new Error("Eid date is required before going live");
    }
    if (!current.prayers.some((prayer) => prayer.time.trim())) {
      throw new Error("Add at least one Eid prayer time before going live");
    }
  }

  return saveMosqueEidConfig({
    eidType,
    eidDate: current.date ?? format(new Date(), "yyyy-MM-dd"),
    eidPrayers: current.prayers,
    live,
  });
}

export async function resetMosquePrayerSection(section: "daily" | "jumuah" | "eid") {
  const config = await getMosquePrayerConfig();
  if (!config) return;

  if (section === "daily") {
    await db.mosquePrayerConfig.update({
      where: { id: config.id },
      data: {
        dailyAdhanConfig: Prisma.DbNull,
        dailyIqamaConfig: Prisma.DbNull,
      },
    });
    return;
  }

  if (section === "jumuah") {
    await db.mosqueJumuahSlot.deleteMany({
      where: { mosquePrayerConfigId: config.id },
    });
    return;
  }

  await db.$transaction([
    db.mosqueEidSlot.deleteMany({
      where: { mosquePrayerConfigId: config.id },
    }),
    db.mosquePrayerConfig.update({
      where: { id: config.id },
      data: {
        eidType: null,
        eidDate: null,
        eidFitrDate: null,
        eidFitrLive: false,
        eidAdhaDate: null,
        eidAdhaLive: false,
      },
    }),
  ]);
}

export async function deleteMosquePrayerConfig() {
  await db.mosquePrayerConfig.deleteMany({
    where: { id: MOSQUE_PRAYER_CONFIG_ID },
  });
}

export function getDailyAdhanConfigFromMosque(
  config: MosquePrayerConfigWithRelations | null,
) {
  return mergeConfigJson(
    defaultAdhanConfig(),
    parseDailyAdhanConfig(config?.dailyAdhanConfig) ?? undefined,
  );
}

export function getDailyIqamaConfigFromMosque(
  config: MosquePrayerConfigWithRelations | null,
) {
  return mergeConfigJson(
    defaultIqamaConfig(),
    parseDailyIqamaConfig(config?.dailyIqamaConfig) ?? undefined,
  );
}
