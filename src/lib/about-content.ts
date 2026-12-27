import "server-only";

import { cache } from "react";
import { db } from "@/lib/db";
import {
  ABOUT_SETTING_KEYS,
  type AboutPageContent,
  type AboutValue,
  type AboutValueIconKey,
} from "@/lib/about-content-types";
import { ESTABLISHED_DATE } from "@/lib/constants";
import { getSettingsMap } from "@/lib/queries";
import { COMMITTEE_MEMBERS } from "@/lib/seed-data";
import type { CommitteeMember } from "@/types";

export type { AboutPageContent, AboutValue, AboutValueIconKey } from "@/lib/about-content-types";
export { ABOUT_VALUE_ICON_KEYS, ABOUT_SETTING_KEYS } from "@/lib/about-content-types";

const DEFAULT_MISSION_PARAGRAPH_1 =
  "To serve the Muslim community of Clondalkin by providing a centre for the five daily prayers, Jumu'ah, Islamic education, and charitable outreach — while fostering understanding and good relations with our neighbours.";
const DEFAULT_MISSION_PARAGRAPH_2 =
  "We strive to nurture faith, knowledge, and compassion in every member of our community, from the youngest child learning their first surah to elders sharing wisdom and experience.";
const DEFAULT_HISTORY_PARAGRAPH_1 =
  "Established on 12 June 2014 by a group of dedicated community members, Al Khidmah began as a small prayer space serving a handful of families in Clondalkin. Through the generosity of donors and volunteers, we expanded into a full community centre.";
const DEFAULT_HISTORY_PARAGRAPH_2 =
  "Today, we serve hundreds of families with daily prayers, weekend Quran classes, youth programmes, Ramadan iftars, and charitable initiatives. Our registered charity status ensures transparency and accountability in all our financial operations.";

export const DEFAULT_ABOUT_STORY = {
  missionTitle: "Our Mission",
  missionDescription: `${DEFAULT_MISSION_PARAGRAPH_1}\n\n${DEFAULT_MISSION_PARAGRAPH_2}`,
  missionImageUrl: "",
  historyTitle: "Our History",
  historyDescription: `${DEFAULT_HISTORY_PARAGRAPH_1}\n\n${DEFAULT_HISTORY_PARAGRAPH_2}`,
  historyImageUrl: "",
  establishedDate: ESTABLISHED_DATE,
} as const;

const DEFAULT_VALUES: AboutValue[] = [
  {
    id: "value-education",
    icon: "book",
    logoUrl: "",
    title: "Education",
    description:
      "Providing Quran and Islamic education for children and adults of all backgrounds.",
  },
  {
    id: "value-charity",
    icon: "heart",
    logoUrl: "",
    title: "Charity",
    description:
      "Supporting the needy through zakah, sadaqah, and community welfare programmes.",
  },
  {
    id: "value-community",
    icon: "users",
    logoUrl: "",
    title: "Community",
    description:
      "Building a welcoming space for worship, fellowship, and cultural connection.",
  },
  {
    id: "value-excellence",
    icon: "award",
    logoUrl: "",
    title: "Excellence",
    description:
      "Upholding the highest standards as a registered and verified charity.",
  },
];

function parseBoolean(value: string | undefined, fallback: boolean) {
  if (value === undefined) return fallback;
  return value === "true";
}

function parseJsonArray<T>(value: string | undefined, fallback: T[]): T[] {
  if (!value?.trim()) return fallback;

  try {
    const parsed = JSON.parse(value) as unknown;
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}

function normalizeValueIcon(icon: unknown): AboutValueIconKey {
  if (
    typeof icon === "string" &&
    (["book", "heart", "users", "award"] as const).includes(icon as AboutValueIconKey)
  ) {
    return icon as AboutValueIconKey;
  }
  return "book";
}

function normalizeLogoUrl(logoUrl: unknown) {
  return typeof logoUrl === "string" ? logoUrl.trim() : "";
}

function settingText(
  map: Record<string, string>,
  key: string,
  fallback: string,
) {
  const value = map[key]?.trim();
  return value || fallback;
}

function storyDescription(
  map: Record<string, string>,
  descriptionKey: string,
  paragraph1Key: string,
  paragraph2Key: string,
  fallback: string,
  defaultParagraph1: string,
  defaultParagraph2: string,
) {
  const description = map[descriptionKey]?.trim();
  if (description) return description;

  const paragraph1 = map[paragraph1Key]?.trim();
  const paragraph2 = map[paragraph2Key]?.trim();
  if (paragraph1 || paragraph2) {
    return [paragraph1 || defaultParagraph1, paragraph2 || defaultParagraph2]
      .filter(Boolean)
      .join("\n\n");
  }

  return fallback;
}

function normalizeValues(values: AboutValue[]): AboutValue[] {
  return values
    .filter((item) => item.title?.trim() && item.description?.trim())
    .map((item, index) => ({
      id: item.id?.trim() || `value-${index + 1}`,
      icon: normalizeValueIcon(item.icon),
      logoUrl: normalizeLogoUrl(item.logoUrl),
      title: item.title.trim(),
      description: item.description.trim(),
    }));
}

function normalizeCommittee(members: CommitteeMember[]): CommitteeMember[] {
  return members
    .filter((item) => item.name?.trim() && item.role?.trim())
    .map((item, index) => ({
      id: item.id?.trim() || `member-${index + 1}`,
      name: item.name.trim(),
      role: item.role.trim(),
      bio: item.bio?.trim() ?? "",
      imageUrl: item.imageUrl?.trim() ?? "",
      published: item.published !== false,
    }));
}

export const getAboutPageContent = cache(async (): Promise<AboutPageContent> => {
  const map = await getSettingsMap();

  const values = normalizeValues(
    parseJsonArray(map[ABOUT_SETTING_KEYS.values], DEFAULT_VALUES),
  );
  const committee = normalizeCommittee(
    parseJsonArray(map[ABOUT_SETTING_KEYS.committee], COMMITTEE_MEMBERS),
  );

  return {
    missionTitle: settingText(
      map,
      ABOUT_SETTING_KEYS.missionTitle,
      DEFAULT_ABOUT_STORY.missionTitle,
    ),
    missionDescription: storyDescription(
      map,
      ABOUT_SETTING_KEYS.missionDescription,
      ABOUT_SETTING_KEYS.missionParagraph1,
      ABOUT_SETTING_KEYS.missionParagraph2,
      DEFAULT_ABOUT_STORY.missionDescription,
      DEFAULT_MISSION_PARAGRAPH_1,
      DEFAULT_MISSION_PARAGRAPH_2,
    ),
    missionImageUrl: map[ABOUT_SETTING_KEYS.missionImageUrl]?.trim() ?? "",
    historyTitle: settingText(
      map,
      ABOUT_SETTING_KEYS.historyTitle,
      DEFAULT_ABOUT_STORY.historyTitle,
    ),
    historyDescription: storyDescription(
      map,
      ABOUT_SETTING_KEYS.historyDescription,
      ABOUT_SETTING_KEYS.historyParagraph1,
      ABOUT_SETTING_KEYS.historyParagraph2,
      DEFAULT_ABOUT_STORY.historyDescription,
      DEFAULT_HISTORY_PARAGRAPH_1,
      DEFAULT_HISTORY_PARAGRAPH_2,
    ),
    historyImageUrl: map[ABOUT_SETTING_KEYS.historyImageUrl]?.trim() ?? "",
    establishedDate: settingText(
      map,
      ABOUT_SETTING_KEYS.establishedDate,
      DEFAULT_ABOUT_STORY.establishedDate,
    ),
    valuesVisible: parseBoolean(map[ABOUT_SETTING_KEYS.valuesVisible], true),
    committeeVisible: parseBoolean(map[ABOUT_SETTING_KEYS.committeeVisible], true),
    values: values.length > 0 ? values : DEFAULT_VALUES,
    committee: committee.length > 0 ? committee : COMMITTEE_MEMBERS,
  };
});

export async function saveAboutPageContent(content: AboutPageContent) {
  const entries: Array<[string, string]> = [
    [ABOUT_SETTING_KEYS.missionTitle, content.missionTitle.trim()],
    [ABOUT_SETTING_KEYS.missionDescription, content.missionDescription.trim()],
    [ABOUT_SETTING_KEYS.missionImageUrl, content.missionImageUrl.trim()],
    [ABOUT_SETTING_KEYS.historyTitle, content.historyTitle.trim()],
    [ABOUT_SETTING_KEYS.historyDescription, content.historyDescription.trim()],
    [ABOUT_SETTING_KEYS.historyImageUrl, content.historyImageUrl.trim()],
    [ABOUT_SETTING_KEYS.establishedDate, content.establishedDate.trim()],
    [ABOUT_SETTING_KEYS.valuesVisible, String(content.valuesVisible)],
    [ABOUT_SETTING_KEYS.committeeVisible, String(content.committeeVisible)],
    [ABOUT_SETTING_KEYS.values, JSON.stringify(normalizeValues(content.values))],
    [
      ABOUT_SETTING_KEYS.committee,
      JSON.stringify(normalizeCommittee(content.committee)),
    ],
  ];

  await Promise.all(
    entries.map(([key, value]) =>
      db.setting.upsert({
        where: { key },
        update: { value },
        create: { key, value },
      }),
    ),
  );
}
