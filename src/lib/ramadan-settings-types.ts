export const RAMADAN_NOTES_MAX_LENGTH = 900;
export const RAMADAN_SUHOOR_OFFSET_MIN = 0;
export const RAMADAN_SUHOOR_OFFSET_MAX = 30;
export const DEFAULT_RAMADAN_SUHOOR_OFFSET_MINUTES = 10;
/** Storage cap for HTML markup wrapping the plain-text limit. */
export const RAMADAN_NOTES_HTML_MAX_LENGTH = 12000;
export const RAMADAN_QR_MAX_SLOTS = 6;

export const DEFAULT_RAMADAN_NOTES_MESSAGE = `ISHA PRAYER TIME IS SPECIFIC TO AL-KHIDMAH, START & END OF RAMADAN SUBJECT TO THE SIGHTING OF THE MOON.

FITRANA €9 PER PERSON, YOU MAY TRANSFER (REF FITRANA 25) TO OUR BANK AC NAME: AL-KHIDMAH COMMUNITY, AC NO-19237086, NSC-933295 IBAN: IE40AIBK93329519237086 SWIFT: AIBKIE2D, IF YOU ARE PAYING YOUR ZAKAH PLEASE WRITE 'ZAKAH 25'.

YOU CAN ALSO PAY YOUR DONATIONS SECURELY USING CONTACTLESS PAYMENT AVAILABLE IN UPSTAIRS ENTRANCE / USE OUR QR CODE OR ASK A VOLUNTEER TO PAY USING YOUR BANK CARD.

"When a person dies, his deeds come to an end, except for three: ongoing charity (Sadaqah Jariyah), knowledge that is benefited from, and a righteous child who prays for him." (Sahih Muslim) May Allah accept our fasting and Ibadah. Please donate generously to the above account.`;

export type RamadanQrSlotCount = 3 | 6;

export interface RamadanSettingsData {
  notesMessage: string;
  qrSlotCount: RamadanQrSlotCount;
  startDayOffset: number;
  isThirtyDayMonth: boolean;
  suhoorOffsetMinutes: number;
}

export interface RamadanDonationCategoryOption {
  id: string;
  name: string;
  donationUrl: string;
}

export interface RamadanPaymentQRItem {
  id?: string;
  category: string;
  url: string;
  qrImage?: string | null;
  order: number;
  enabled: boolean;
}

export const EMPTY_RAMADAN_SETTINGS: RamadanSettingsData = {
  notesMessage: DEFAULT_RAMADAN_NOTES_MESSAGE,
  qrSlotCount: 6,
  startDayOffset: 0,
  isThirtyDayMonth: false,
  suhoorOffsetMinutes: DEFAULT_RAMADAN_SUHOOR_OFFSET_MINUTES,
};

export function normalizeRamadanSuhoorOffsetMinutes(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number.parseInt(String(value), 10);
  if (!Number.isFinite(parsed)) return DEFAULT_RAMADAN_SUHOOR_OFFSET_MINUTES;
  return Math.min(
    RAMADAN_SUHOOR_OFFSET_MAX,
    Math.max(RAMADAN_SUHOOR_OFFSET_MIN, Math.trunc(parsed)),
  );
}

export function normalizeRamadanStartDayOffset(value: unknown): number {
  const parsed = typeof value === "number" ? value : Number.parseInt(String(value), 10);
  if (!Number.isFinite(parsed)) return 0;
  return Math.min(5, Math.max(-5, Math.trunc(parsed)));
}

export function normalizeRamadanQrSlotCount(value?: unknown): RamadanQrSlotCount {
  void value;
  return RAMADAN_QR_MAX_SLOTS;
}

export function emptyPaymentQrSlots(count: RamadanQrSlotCount): RamadanPaymentQRItem[] {
  return Array.from({ length: count }, (_, index) => ({
    category: "",
    url: "",
    qrImage: null,
    order: index,
    enabled: false,
  }));
}

export function mergePaymentQrSlots(
  saved: RamadanPaymentQRItem[],
  slotCount: RamadanQrSlotCount
): RamadanPaymentQRItem[] {
  const base = emptyPaymentQrSlots(slotCount);
  for (const item of saved) {
    if (item.order >= 0 && item.order < slotCount) {
      base[item.order] = { ...item, order: item.order };
    }
  }
  return base;
}
