"use client";

import { useEffect, useMemo, useState } from "react";
import { format, parseISO } from "date-fns";
import {
  Loader2,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  buildAdminFormDefaults,
  DEFAULT_EID_ADHA_TIMES,
  DEFAULT_EID_FITR_TIMES,
  defaultJumuahAdminSlots,
  getEidPrayerLabel,
  getJumuahPrayerLabel,
  isFriday,
  jumuahSlotsFromRecord,
  type JumuahAdminSlot,
} from "@/lib/prayer-times-client";
import {
  defaultAdhanConfig,
  defaultAdhanConfigEntry,
  type DailyAdhanConfig,
  type PrayerAdhanConfig,
} from "@/lib/prayer-adhan";
import {
  defaultIqamaConfig,
  defaultIqamaConfigEntry,
  formatIqamaDisplay,
  resolvePrayerSlotWithIqama,
  type DailyIqamaConfig,
  type DailyPrayerKey,
  type PrayerIqamaConfig,
  type ResolvedPrayerSlot,
} from "@/lib/prayer-iqama";
import { resolveAdhan } from "@/lib/prayer-adhan";
import { formatPrayerTime24h } from "@/lib/prayer-times-client";
import {
  AdminAdhanApiTime,
  AdminAdhanField,
} from "@/components/admin/admin-adhan-offset-field";
import { AdminIqamaField } from "@/components/admin/admin-iqama-field";
import { AdminPrayerTimetablesHomeSectionPanel } from "@/components/admin/admin-prayer-timetables-home-section-panel";
import { AdminRamadanTimetableTab } from "@/components/admin/admin-ramadan-timetable-tab";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import type { PrayerTimesResponse } from "@/lib/prayer-times-client";
import type { MosqueEidSettingsRecord, MosquePrayerConfigRecord } from "@/types";

type OverrideSection = "daily" | "jumuah" | "eid";

function TabActions({
  saving,
  loading,
  disabled,
  onLoad,
  onSave,
  onReset,
}: {
  saving: boolean;
  loading?: boolean;
  disabled?: boolean;
  onLoad?: () => void;
  onSave: () => void;
  onReset?: () => void;
}) {
  return (
    <div className="admin-prayer-times-tab-actions">
      {onLoad && (
        <Button
          type="button"
          variant="outline"
          disabled={saving || loading || disabled}
          onClick={onLoad}
        >
          {loading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
          <RefreshCw className="mr-2 h-4 w-4" />
          Load
        </Button>
      )}
      <Button
        type="button"
        className="btn-gold"
        disabled={saving || loading || disabled}
        onClick={onSave}
      >
        {saving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
        <Save className="mr-2 h-4 w-4" />
        Save
      </Button>
      {onReset && (
        <Button
          type="button"
          variant="outline"
          disabled={saving || loading || disabled}
          onClick={onReset}
        >
          <RotateCcw className="mr-2 h-4 w-4" />
          Reset
        </Button>
      )}
    </div>
  );
}

const DAILY_PRAYERS = [
  { key: "fajr", label: "Fajr" },
  { key: "dhuhr", label: "Dhuhr" },
  { key: "asr", label: "Asr" },
  { key: "maghrib", label: "Maghrib" },
  { key: "isha", label: "Isha" },
] as const satisfies ReadonlyArray<{ key: DailyPrayerKey; label: string }>;

const LAST_EID_TYPE_KEY = "prayer-times-last-eid-type";

interface AdminFormState {
  date: string;
  apiAdhan: Record<DailyPrayerKey, string>;
  adhanConfig: DailyAdhanConfig;
  fajrIqama: string;
  dhuhrIqama: string;
  asrIqama: string;
  maghribIqama: string;
  ishaIqama: string;
  iqamaConfig: DailyIqamaConfig;
}

const emptyForm: AdminFormState = {
  date: "",
  apiAdhan: {
    fajr: "",
    dhuhr: "",
    asr: "",
    maghrib: "",
    isha: "",
  },
  adhanConfig: defaultAdhanConfig(),
  fajrIqama: "",
  dhuhrIqama: "",
  asrIqama: "",
  maghribIqama: "",
  ishaIqama: "",
  iqamaConfig: defaultIqamaConfig(),
};

function todayDateKey() {
  return format(new Date(), "yyyy-MM-dd");
}

function readLastEidType(): "FITR" | "ADHA" {
  if (typeof window === "undefined") return "ADHA";
  const stored = window.localStorage.getItem(LAST_EID_TYPE_KEY);
  return stored === "FITR" ? "FITR" : "ADHA";
}

function writeLastEidType(type: "FITR" | "ADHA") {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(LAST_EID_TYPE_KEY, type);
}

function defaultEidPrayersForType(eidType: "FITR" | "ADHA") {
  const source =
    eidType === "FITR" ? DEFAULT_EID_FITR_TIMES : DEFAULT_EID_ADHA_TIMES;
  return source.map((item) => ({ index: item.index, time: item.iqama }));
}

type EidFormState = {
  date: string;
  live: boolean;
  prayers: Array<{ index: number; time: string }>;
};

function emptyEidForm(eidType: "FITR" | "ADHA"): EidFormState {
  return {
    date: todayDateKey(),
    live: false,
    prayers: defaultEidPrayersForType(eidType),
  };
}

function eidFormFromSettings(
  settings: MosqueEidSettingsRecord | undefined,
  eidType: "FITR" | "ADHA",
): EidFormState {
  if (!settings) return emptyEidForm(eidType);

  return {
    date: settings.date ?? todayDateKey(),
    live: settings.live,
    prayers: settings.prayers.length
      ? settings.prayers.map((item) => ({
          index: item.index,
          time: item.time || "",
        }))
      : defaultEidPrayersForType(eidType),
  };
}

function eidStatusLabel(form: EidFormState) {
  if (!form.live) return "Draft";
  if (form.date < todayDateKey()) return "Ended";
  return "Live";
}

function apiAdhanFromDefaults(
  defaults: PrayerTimesResponse,
): Record<DailyPrayerKey, string> {
  return {
    fajr: defaults.prayers.fajr.adhan || "",
    dhuhr: defaults.prayers.dhuhr?.adhan || "",
    asr: defaults.prayers.asr.adhan || "",
    maghrib: defaults.prayers.maghrib.adhan || "",
    isha: defaults.prayers.isha.adhan || "",
  };
}

function formatAdminActualIqama(slot: ResolvedPrayerSlot): string {
  const display = formatIqamaDisplay(slot);
  if (/^\d{1,2}:\d{2}$/.test(display)) {
    return formatPrayerTime24h(display);
  }
  return display;
}

function buildActualIqamaByPrayer(
  form: AdminFormState,
): Record<DailyPrayerKey, string> {
  const maghribAdhan = resolveAdhan(
    form.apiAdhan.maghrib,
    form.adhanConfig.maghrib ?? defaultAdhanConfigEntry(),
  );
  const maghribSlot = resolvePrayerSlotWithIqama(
    maghribAdhan,
    form.iqamaConfig.maghrib ?? defaultIqamaConfigEntry("maghrib"),
    { legacyIqama: form.maghribIqama },
  );

  const result = {} as Record<DailyPrayerKey, string>;

  for (const { key } of DAILY_PRAYERS) {
    const adhan = resolveAdhan(
      form.apiAdhan[key],
      form.adhanConfig[key] ?? defaultAdhanConfigEntry(),
    );
    const slot = resolvePrayerSlotWithIqama(
      adhan,
      form.iqamaConfig[key] ?? defaultIqamaConfigEntry(key),
      {
        legacyIqama: form[`${key}Iqama` as keyof AdminFormState] as string,
        maghribSlot: key === "isha" ? maghribSlot : undefined,
      },
    );
    result[key] = formatAdminActualIqama(slot);
  }

  return result;
}

function mergeDailyFormWithDefaults(
  defaults: PrayerTimesResponse,
  config: MosquePrayerConfigRecord | null,
  previewDate: string,
): AdminFormState {
  const apiAdhan = apiAdhanFromDefaults(defaults);
  const base = buildAdminFormDefaults(defaults, null, []);

  return {
    date: previewDate,
    apiAdhan,
    adhanConfig: config?.adhanConfig ?? defaultAdhanConfig(),
    fajrIqama: base.fajrIqama,
    dhuhrIqama: base.dhuhrIqama,
    asrIqama: base.asrIqama,
    maghribIqama: base.maghribIqama,
    ishaIqama: base.ishaIqama,
    iqamaConfig: config?.iqamaConfig ?? defaultIqamaConfig(),
  };
}

export function AdminPrayerTimesManager() {
  const [previewDate, setPreviewDate] = useState(() => todayDateKey());
  const [eidType, setEidType] = useState<"FITR" | "ADHA">("ADHA");
  const [eidForms, setEidForms] = useState<Record<"FITR" | "ADHA", EidFormState>>(
    () => ({
      FITR: emptyEidForm("FITR"),
      ADHA: emptyEidForm("ADHA"),
    }),
  );
  const eidDate = eidForms[eidType].date;
  const eidPrayers = eidForms[eidType].prayers;
  const eidLive = eidForms[eidType].live;
  const [form, setForm] = useState<AdminFormState>(emptyForm);
  const [jumuahSlots, setJumuahSlots] = useState<JumuahAdminSlot[]>(
    defaultJumuahAdminSlots,
  );
  const [formLoading, setFormLoading] = useState(true);
  const [savingSection, setSavingSection] = useState<OverrideSection | null>(
    null,
  );
  const [reloadKey, setReloadKey] = useState(0);

  const selectedFriday = useMemo(() => {
    if (!previewDate) return false;
    return isFriday(parseISO(previewDate));
  }, [previewDate]);

  const actualIqamaByPrayer = useMemo(
    () => buildActualIqamaByPrayer(form),
    [form],
  );

  async function loadPrayerConfig(
    date = previewDate || todayDateKey(),
    options?: { silent?: boolean },
  ) {
    setFormLoading(true);
    try {
      const response = await fetch(`/api/admin/prayer-times?date=${date}`);
      if (!response.ok) throw new Error("Failed");

      const data = await response.json();
      const config = (data.config ?? null) as MosquePrayerConfigRecord | null;

      setForm(mergeDailyFormWithDefaults(data.defaults, config, date));
      setJumuahSlots(
        jumuahSlotsFromRecord(config ? { jumuah: config.jumuah } : null),
      );

      const nextForms = {
        FITR: eidFormFromSettings(config?.eids?.FITR, "FITR"),
        ADHA: eidFormFromSettings(config?.eids?.ADHA, "ADHA"),
      };
      setEidForms(nextForms);

      if (config?.eidType) {
        setEidType(config.eidType);
        writeLastEidType(config.eidType);
      } else if (nextForms.FITR.live) {
        setEidType("FITR");
        writeLastEidType("FITR");
      } else if (nextForms.ADHA.live) {
        setEidType("ADHA");
        writeLastEidType("ADHA");
      } else {
        setEidType(readLastEidType());
      }

      if (!options?.silent) {
        toast.success("Daily prayer times loaded");
      }
    } catch {
      toast.error("Failed to load prayer times");
      setForm({ ...emptyForm, date });
    } finally {
      setFormLoading(false);
    }
  }

  useEffect(() => {
    void loadPrayerConfig(previewDate || todayDateKey(), { silent: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [previewDate, reloadKey]);

  async function handleDailyLoad() {
    await loadPrayerConfig(previewDate || todayDateKey());
  }

  function updateAdhanConfig(
    prayer: DailyPrayerKey,
    config: PrayerAdhanConfig,
  ) {
    setForm((current) => ({
      ...current,
      adhanConfig: {
        ...current.adhanConfig,
        [prayer]: config,
      },
    }));
  }

  function updateIqamaConfig(
    prayer: DailyPrayerKey,
    config: PrayerIqamaConfig,
  ) {
    setForm((current) => ({
      ...current,
      iqamaConfig: {
        ...current.iqamaConfig,
        [prayer]: config,
      },
    }));
  }

  function addJumuah() {
    setJumuahSlots((current) => [
      ...current,
      { index: current.length + 1, adhan: "", iqama: "" },
    ]);
  }

  function removeJumuah(index: number) {
    setJumuahSlots((current) =>
      current
        .filter((item) => item.index !== index)
        .map((item, idx) => ({ ...item, index: idx + 1 })),
    );
  }

  function updateSelectedEidForm(
    updater: (current: EidFormState) => EidFormState,
  ) {
    setEidForms((current) => ({
      ...current,
      [eidType]: updater(current[eidType]),
    }));
  }

  function addEidPrayer() {
    updateSelectedEidForm((current) => ({
      ...current,
      prayers: [
        ...current.prayers,
        { index: current.prayers.length + 1, time: "" },
      ],
    }));
  }

  function removeEidPrayer(index: number) {
    updateSelectedEidForm((current) => ({
      ...current,
      prayers: current.prayers
        .filter((item) => item.index !== index)
        .map((item, idx) => ({ ...item, index: idx + 1 })),
    }));
  }

  function selectEidType(nextType: "FITR" | "ADHA") {
    writeLastEidType(nextType);
    setEidType(nextType);
  }

  async function postOverride(payload: Record<string, unknown>) {
    const response = await fetch("/api/admin/prayer-times", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (!response.ok) {
      const data = await response.json();
      throw new Error(data.error || "Save failed");
    }

    return response.json();
  }

  function jumuahPayloadSlots() {
    return jumuahSlots.map((slot) => ({
      index: slot.index,
      adhan: slot.adhan || null,
      iqama: slot.iqama || slot.adhan || null,
    }));
  }

  async function saveSection(section: OverrideSection) {
    if (section === "eid" && !eidDate) {
      toast.error("Please select an Eid date");
      return;
    }

    setSavingSection(section);
    try {
      if (section === "daily") {
        await postOverride({
          section: "daily",
          adhanConfig: form.adhanConfig,
          iqamaConfig: form.iqamaConfig,
        });
        toast.success("Daily prayer times saved");
      }

      if (section === "jumuah") {
        const result = await postOverride({
          section: "jumuah",
          jumuah: jumuahPayloadSlots(),
        });
        if (result?.config) {
          setJumuahSlots(
            jumuahSlotsFromRecord({ jumuah: result.config.jumuah }),
          );
        }
        toast.success("Jumu'ah prayer times saved");
      }

      if (section === "eid") {
        await postOverride({
          section: "eid",
          eidAction: "save",
          eidDate,
          eidType,
          eidPrayers,
        });
        toast.success(
          eidLive
            ? "Eid prayer times saved"
            : "Eid prayer times saved as draft",
        );
      }

      setReloadKey((key) => key + 1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to save");
    } finally {
      setSavingSection(null);
    }
  }

  async function publishSelectedEid(live: boolean) {
    if (!eidDate) {
      toast.error("Please select an Eid date");
      return;
    }

    if (live && !eidPrayers.some((prayer) => prayer.time.trim())) {
      toast.error("Add at least one Eid prayer time before going live");
      return;
    }

    const eidName = eidType === "FITR" ? "Eid-ul-Fitr" : "Eid-ul-Adha";
    const otherLive =
      eidType === "FITR" ? eidForms.ADHA.live : eidForms.FITR.live;
    const confirmed = live
      ? confirm(
          otherLive
            ? `Publish ${eidName} now? The other Eid will be taken offline.`
            : `Publish ${eidName} on the homepage and TV?`,
        )
      : confirm(`Take ${eidName} offline?`);
    if (!confirmed) return;

    setSavingSection("eid");
    try {
      await postOverride({
        section: "eid",
        eidAction: live ? "goLive" : "takeOffline",
        eidDate,
        eidType,
        eidPrayers,
      });
      toast.success(live ? `${eidName} is live` : `${eidName} is offline`);
      setReloadKey((key) => key + 1);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to update Eid");
    } finally {
      setSavingSection(null);
    }
  }

  async function resetSection(section: OverrideSection) {
    const labels: Record<OverrideSection, string> = {
      daily: "daily prayer overrides",
      jumuah: "Jumu'ah overrides",
      eid: "Eid overrides",
    };

    if (!confirm(`Reset ${labels[section]} to defaults?`)) return;

    const payload: Record<string, unknown> = {
      action: "reset",
      section,
    };

    const response = await fetch("/api/admin/prayer-times", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (response.ok) {
      toast.success("Override reset to defaults");
      setReloadKey((key) => key + 1);
    } else {
      toast.error("Failed to reset override");
    }
  }

  return (
    <div className="space-y-6">
      <AdminPrayerTimetablesHomeSectionPanel />

      <Tabs defaultValue="schedule" className="admin-prayer-times-tabs">
      <TabsList variant="line" className="admin-prayer-times-tabs-list">
        <TabsTrigger value="schedule">Daily Timetable</TabsTrigger>
        <TabsTrigger value="ramadan">Ramadan Timetable</TabsTrigger>
      </TabsList>

      <TabsContent
        value="schedule"
        className="admin-prayer-times-tab-content admin-prayer-times-tab-content--schedule"
      >
        <Tabs defaultValue="daily" className="admin-prayer-times-inner-tabs">
          <TabsList
            variant="line"
            className="admin-prayer-times-inner-tabs-list"
          >
            <TabsTrigger value="daily">Daily Prayer Times</TabsTrigger>
            <TabsTrigger value="jumuah">Jumu&apos;ah Prayer</TabsTrigger>
            <TabsTrigger value="eid">Eid Prayer</TabsTrigger>
          </TabsList>

          <TabsContent
            value="daily"
            className="admin-prayer-times-inner-tab-content"
          >
            <div className="admin-prayer-times-tab-section">
              <div className="admin-prayer-times-tab-header admin-prayer-times-tab-header-daily">
                <div>
                  {formLoading && (
                    <p className="mt-2 flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin text-gold" />
                      Loading…
                    </p>
                  )}
                </div>
                <div className="space-y-2 sm:w-56">
                  <Label htmlFor="daily-preview-date">Preview date</Label>
                  <Input
                    id="daily-preview-date"
                    type="date"
                    value={previewDate}
                    onChange={(event) => setPreviewDate(event.target.value)}
                    required
                  />
                </div>
              </div>
              <div className="admin-prayer-times-tab-body">
                <div
                  className={cn(
                    "admin-prayer-times-table-wrap",
                    formLoading && "pointer-events-none opacity-60",
                  )}
                >
                  <Table className="prayer-times-table admin-prayer-times-table admin-prayer-times-table--daily">
                    <colgroup>
                      <col className="admin-prayer-times-col-prayer" />
                      <col className="admin-prayer-times-col-adhan-api" />
                      <col className="admin-prayer-times-col-adhan-adjust" />
                      <col className="admin-prayer-times-col-iqama" />
                      <col className="admin-prayer-times-col-iqama-actual" />
                    </colgroup>
                    <TableHeader>
                      <TableRow className="prayer-times-table-head hover:bg-transparent">
                        <TableHead className="prayer-times-table-head-cell">
                          Prayer
                        </TableHead>
                        <TableHead className="prayer-times-table-head-cell admin-prayer-times-adhan-api-head">
                          Adhan (API)
                        </TableHead>
                        <TableHead className="prayer-times-table-head-cell">
                          Adhan
                        </TableHead>
                        <TableHead className="prayer-times-table-head-cell">
                          Iqama
                        </TableHead>
                        <TableHead className="prayer-times-table-head-cell">
                          Actual Iqama Time
                        </TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {DAILY_PRAYERS.map((prayer) => {
                        const disabled =
                          selectedFriday && prayer.key === "dhuhr";

                        return (
                          <TableRow
                            key={prayer.key}
                            className={cn(
                              "prayer-times-table-row",
                              disabled && "prayer-times-table-row-muted",
                            )}
                          >
                            <TableCell className="prayer-times-table-cell font-medium">
                              {prayer.label}
                              {disabled && (
                                <span className="mt-1 block text-xs text-muted-foreground">
                                  Replaced by Jumu&apos;ah on Fridays
                                </span>
                              )}
                            </TableCell>
                            <TableCell className="prayer-times-table-cell admin-prayer-times-adhan-api-cell">
                              <AdminAdhanApiTime
                                apiAdhan={form.apiAdhan[prayer.key]}
                              />
                            </TableCell>
                            <TableCell className="prayer-times-table-cell admin-prayer-times-adhan-adjust-cell">
                              <AdminAdhanField
                                apiAdhan={form.apiAdhan[prayer.key]}
                                disabled={disabled}
                                config={
                                  form.adhanConfig[prayer.key] ??
                                  defaultAdhanConfigEntry()
                                }
                                onChange={(config) =>
                                  updateAdhanConfig(prayer.key, config)
                                }
                              />
                            </TableCell>
                            <TableCell className="prayer-times-table-cell admin-prayer-times-iqama-cell">
                              <AdminIqamaField
                                prayer={prayer.key}
                                disabled={disabled}
                                config={
                                  form.iqamaConfig[prayer.key] ??
                                  defaultIqamaConfigEntry(prayer.key)
                                }
                                legacyIqama={
                                  form[
                                    `${prayer.key}Iqama` as keyof AdminFormState
                                  ] as string
                                }
                                onChange={(config) =>
                                  updateIqamaConfig(prayer.key, config)
                                }
                              />
                            </TableCell>
                            <TableCell className="prayer-times-table-cell admin-prayer-times-iqama-actual-cell">
                              <span
                                className={cn(
                                  "admin-iqama-actual-time",
                                  /^\d{2}:\d{2}$/.test(
                                    actualIqamaByPrayer[prayer.key],
                                  ) && "admin-iqama-actual-time--time",
                                )}
                              >
                                {disabled
                                  ? "Jumu'ah"
                                  : actualIqamaByPrayer[prayer.key]}
                              </span>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
              </div>
            </div>

            <TabActions
              saving={savingSection === "daily"}
              loading={formLoading}
              disabled={formLoading}
              onLoad={handleDailyLoad}
              onSave={() => saveSection("daily")}
              onReset={() => resetSection("daily")}
            />
          </TabsContent>

          <TabsContent
            value="jumuah"
            className="admin-prayer-times-inner-tab-content"
          >
            <div className="admin-prayer-times-tab-section">
              <div className="admin-prayer-times-tab-header sm:justify-end">
                <Button type="button" variant="outline" onClick={addJumuah}>
                  <Plus className="mr-2 h-4 w-4" />
                  Add Jumu&apos;ah Prayer
                </Button>
              </div>
              <div className="admin-prayer-times-tab-body">
                {jumuahSlots.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    No Jumu&apos;ah prayers.
                  </p>
                ) : (
                  <>
                    <div className="admin-prayer-times-table-wrap admin-jumuah-table-desktop">
                      <Table className="prayer-times-table admin-prayer-times-table admin-prayer-times-table--slots admin-prayer-times-table--jumuah">
                        <colgroup>
                          <col className="admin-prayer-times-col-label" />
                          <col className="admin-prayer-times-col-jumuah-time" />
                          <col className="admin-prayer-times-col-jumuah-time" />
                          <col className="admin-prayer-times-col-actions" />
                        </colgroup>
                        <TableHeader>
                          <TableRow className="prayer-times-table-head hover:bg-transparent">
                            <TableHead className="prayer-times-table-head-cell">
                              Prayer
                            </TableHead>
                            <TableHead className="prayer-times-table-head-cell">
                              Adhan
                            </TableHead>
                            <TableHead className="prayer-times-table-head-cell">
                              Iqama
                            </TableHead>
                            <TableHead
                              className="prayer-times-table-head-cell admin-prayer-times-actions-head"
                              aria-label="Actions"
                            />
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {jumuahSlots.map((jumuah) => (
                            <TableRow
                              key={jumuah.index}
                              className="prayer-times-table-row"
                            >
                              <TableCell className="prayer-times-table-cell admin-prayer-times-slot-label-cell font-medium">
                                {getJumuahPrayerLabel(jumuah.index, jumuahSlots.length)}
                              </TableCell>
                              <TableCell className="prayer-times-table-cell admin-prayer-times-value-cell">
                                <Input
                                  type="time"
                                  value={jumuah.adhan}
                                  onChange={(event) =>
                                    setJumuahSlots((current) =>
                                      current.map((item) =>
                                        item.index === jumuah.index
                                          ? { ...item, adhan: event.target.value }
                                          : item,
                                      ),
                                    )
                                  }
                                />
                              </TableCell>
                              <TableCell className="prayer-times-table-cell admin-prayer-times-value-cell">
                                <Input
                                  type="time"
                                  value={jumuah.iqama}
                                  onChange={(event) =>
                                    setJumuahSlots((current) =>
                                      current.map((item) =>
                                        item.index === jumuah.index
                                          ? { ...item, iqama: event.target.value }
                                          : item,
                                      ),
                                    )
                                  }
                                />
                              </TableCell>
                              <TableCell className="prayer-times-table-cell admin-prayer-times-actions-cell">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => removeJumuah(jumuah.index)}
                                  aria-label={`Delete ${getJumuahPrayerLabel(jumuah.index, jumuahSlots.length)}`}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                    <div className="admin-jumuah-cards-mobile">
                      {jumuahSlots.map((jumuah) => (
                        <div
                          key={`mobile-${jumuah.index}`}
                          className="admin-jumuah-card"
                        >
                          <div className="admin-jumuah-card-header">
                            <p className="font-medium">
                              {getJumuahPrayerLabel(jumuah.index, jumuahSlots.length)}
                            </p>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeJumuah(jumuah.index)}
                              aria-label={`Delete ${getJumuahPrayerLabel(jumuah.index, jumuahSlots.length)}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
                          </div>
                          <div className="admin-jumuah-card-fields">
                            <div className="space-y-2">
                              <Label htmlFor={`jumuah-adhan-${jumuah.index}`}>
                                Adhan
                              </Label>
                              <Input
                                id={`jumuah-adhan-${jumuah.index}`}
                                type="time"
                                value={jumuah.adhan}
                                onChange={(event) =>
                                  setJumuahSlots((current) =>
                                    current.map((item) =>
                                      item.index === jumuah.index
                                        ? { ...item, adhan: event.target.value }
                                        : item,
                                    ),
                                  )
                                }
                              />
                            </div>
                            <div className="space-y-2">
                              <Label htmlFor={`jumuah-iqama-${jumuah.index}`}>
                                Iqama
                              </Label>
                              <Input
                                id={`jumuah-iqama-${jumuah.index}`}
                                type="time"
                                value={jumuah.iqama}
                                onChange={(event) =>
                                  setJumuahSlots((current) =>
                                    current.map((item) =>
                                      item.index === jumuah.index
                                        ? { ...item, iqama: event.target.value }
                                        : item,
                                    ),
                                  )
                                }
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            <TabActions
              saving={savingSection === "jumuah"}
              onSave={() => saveSection("jumuah")}
            />
          </TabsContent>

          <TabsContent
            value="eid"
            className="admin-prayer-times-inner-tab-content"
          >
            <div className="admin-prayer-times-tab-section">
              <div className="admin-prayer-times-tab-header">
                <div className="space-y-1">
                  {formLoading && (
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Loader2 className="h-4 w-4 animate-spin text-gold" />
                      Loading…
                    </p>
                  )}
                </div>
                <Button
                  type="button"
                  variant="outline"
                  onClick={addEidPrayer}
                  disabled={formLoading}
                >
                  <Plus className="mr-2 h-4 w-4" />
                  Add Eid Prayer
                </Button>
              </div>
              <div className="admin-prayer-times-tab-body admin-prayer-times-tab-body-eid">
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="eid-date">Select EID date</Label>
                    <Input
                      id="eid-date"
                      type="date"
                      value={eidDate}
                      onChange={(event) =>
                        updateSelectedEidForm((current) => ({
                          ...current,
                          date: event.target.value,
                        }))
                      }
                      required
                    />
                  </div>

                  <div className="space-y-2">
                    <Label>Eid celebration</Label>
                    <div className="flex flex-wrap gap-4 pt-2">
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          name="eid-type"
                          checked={eidType === "FITR"}
                          disabled={formLoading}
                          onChange={() => selectEidType("FITR")}
                        />
                        Eid-ul-Fitr
                      </label>
                      <label className="flex items-center gap-2 text-sm">
                        <input
                          type="radio"
                          name="eid-type"
                          checked={eidType === "ADHA"}
                          disabled={formLoading}
                          onChange={() => selectEidType("ADHA")}
                        />
                        Eid-ul-Adha
                      </label>
                    </div>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground">
                  Status:{" "}
                  <span className="font-medium text-foreground">
                    {eidStatusLabel(eidForms[eidType])}
                  </span>
                </p>

                <div
                  className={cn(
                    formLoading && "pointer-events-none opacity-60",
                  )}
                >
                  {eidPrayers.length === 0 ? (
                    <p className="text-sm text-muted-foreground">
                      No Eid prayers yet.
                    </p>
                  ) : (
                    <div className="admin-prayer-times-table-wrap">
                      <Table className="prayer-times-table admin-prayer-times-table admin-prayer-times-table--slots">
                        <colgroup>
                          <col className="admin-prayer-times-col-label" />
                          <col className="admin-prayer-times-col-value" />
                          <col className="admin-prayer-times-col-actions" />
                        </colgroup>
                        <TableHeader>
                          <TableRow className="prayer-times-table-head hover:bg-transparent">
                            <TableHead className="prayer-times-table-head-cell">
                              Prayer
                            </TableHead>
                            <TableHead className="prayer-times-table-head-cell">
                              Time
                            </TableHead>
                            <TableHead
                              className="prayer-times-table-head-cell admin-prayer-times-actions-head"
                              aria-label="Actions"
                            />
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {eidPrayers.map((prayer) => (
                            <TableRow
                              key={prayer.index}
                              className="prayer-times-table-row"
                            >
                              <TableCell className="prayer-times-table-cell font-medium">
                                {getEidPrayerLabel(prayer.index, eidPrayers.length)}
                              </TableCell>
                              <TableCell className="prayer-times-table-cell admin-prayer-times-value-cell">
                                <Input
                                  id={`eid-time-${prayer.index}`}
                                  type="time"
                                  value={prayer.time}
                                  onChange={(event) =>
                                    updateSelectedEidForm((current) => ({
                                      ...current,
                                      prayers: current.prayers.map((item) =>
                                        item.index === prayer.index
                                          ? {
                                              ...item,
                                              time: event.target.value,
                                            }
                                          : item,
                                      ),
                                    }))
                                  }
                                />
                              </TableCell>
                              <TableCell className="prayer-times-table-cell admin-prayer-times-actions-cell">
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => removeEidPrayer(prayer.index)}
                                  aria-label={`Delete ${getEidPrayerLabel(prayer.index, eidPrayers.length)}`}
                                >
                                  <Trash2 className="h-4 w-4 text-destructive" />
                                </Button>
                              </TableCell>
                            </TableRow>
                          ))}
                        </TableBody>
                      </Table>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="admin-prayer-times-tab-actions">
              <Button
                type="button"
                className="btn-gold"
                disabled={savingSection === "eid" || formLoading}
                onClick={() => saveSection("eid")}
              >
                {savingSection === "eid" && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                <Save className="mr-2 h-4 w-4" />
                Save
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={savingSection === "eid" || formLoading}
                onClick={() => publishSelectedEid(true)}
              >
                Confirm & Go Live
              </Button>
              {eidLive && (
                <Button
                  type="button"
                  variant="outline"
                  disabled={savingSection === "eid" || formLoading}
                  onClick={() => publishSelectedEid(false)}
                >
                  Take Offline
                </Button>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </TabsContent>

      <TabsContent value="ramadan" className="admin-prayer-times-tab-content">
        <AdminRamadanTimetableTab />
      </TabsContent>
    </Tabs>
    </div>
  );
}
