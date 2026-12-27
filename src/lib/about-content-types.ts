export const ABOUT_VALUE_ICON_KEYS = [
  "book",
  "heart",
  "users",
  "award",
] as const;

export type AboutValueIconKey = (typeof ABOUT_VALUE_ICON_KEYS)[number];

export interface AboutValue {
  id: string;
  icon: AboutValueIconKey;
  logoUrl: string;
  title: string;
  description: string;
}

export interface AboutPageContent {
  missionTitle: string;
  missionDescription: string;
  missionImageUrl: string;
  historyTitle: string;
  historyDescription: string;
  historyImageUrl: string;
  establishedDate: string;
  valuesVisible: boolean;
  committeeVisible: boolean;
  values: AboutValue[];
  committee: import("@/types").CommitteeMember[];
}

export const ABOUT_SETTING_KEYS = {
  missionTitle: "about_mission_title",
  missionDescription: "about_mission_description",
  missionParagraph1: "about_mission_paragraph_1",
  missionParagraph2: "about_mission_paragraph_2",
  missionImageUrl: "about_mission_image_url",
  historyTitle: "about_history_title",
  historyDescription: "about_history_description",
  historyParagraph1: "about_history_paragraph_1",
  historyParagraph2: "about_history_paragraph_2",
  historyImageUrl: "about_history_image_url",
  establishedDate: "about_established_date",
  valuesVisible: "about_values_visible",
  committeeVisible: "about_committee_visible",
  values: "about_values",
  committee: "about_committee",
} as const;
