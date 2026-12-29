"use client";

import { useCallback, useState } from "react";
import { FileDown, Loader2, Pencil, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { RamadanUpcomingSeasonPanel } from "@/components/admin/ramadan-upcoming-season-panel";
import { RamadanNotes } from "@/components/ramadan/RamadanNotes";
import { RamadanPaymentQR } from "@/components/ramadan/RamadanPaymentQR";
import {
  RamadanTable,
  type RamadanTableRow,
} from "@/components/ramadan/RamadanTable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { downloadPdfFromResponse } from "@/lib/download-pdf-blob";
import { parseJsonResponse } from "@/lib/parse-json-response";
import { addMinutesToTime } from "@/lib/prayer-times-pure";
import { formatRamadanTime } from "@/lib/ramadan-format";
import type { UpcomingRamadanSeasonInfo } from "@/lib/ramadan-season-types";
import {
  EMPTY_RAMADAN_SETTINGS,
  mergePaymentQrSlots,
  normalizeRamadanSuhoorOffsetMinutes,
  RAMADAN_QR_MAX_SLOTS,
  RAMADAN_SUHOOR_OFFSET_MAX,
  RAMADAN_SUHOOR_OFFSET_MIN,
  type RamadanDonationCategoryOption,
  type RamadanPaymentQRItem,
  type RamadanSettingsData,
} from "@/lib/ramadan-settings-types";

interface RamadanRow extends RamadanTableRow {
  taraweeh: string;
  notes: string;
  isCommunityIftar: boolean;
}

export function AdminRamadanTimetableTab() {
  const [year, setYear] = useState<number | null>(null);
  const [season, setSeason] = useState<UpcomingRamadanSeasonInfo | null>(null);
  const [rows, setRows] = useState<RamadanRow[]>([]);
  const [settings, setSettings] = useState<RamadanSettingsData>(
    EMPTY_RAMADAN_SETTINGS,
  );
  const [paymentQrs, setPaymentQrs] = useState<RamadanPaymentQRItem[]>([]);
  const [categories, setCategories] = useState<RamadanDonationCategoryOption[]>(
    [],
  );
  const [loading, setLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [updatingConfig, setUpdatingConfig] = useState(false);
  const [savingNotes, setSavingNotes] = useState(false);
  const [savingQr, setSavingQr] = useState(false);
  const [generatingPdf, setGeneratingPdf] = useState(false);
  const [editingTimes, setEditingTimes] = useState(false);
  const [applyingRules, setApplyingRules] = useState(false);

  const loadData = useCallback(async (options?: { silent?: boolean }) => {
    setLoading(true);
    try {
      const response = await fetch("/api/ramadan/upcoming");
      const data = await parseJsonResponse<{
        error?: string;
        year?: number;
        season?: UpcomingRamadanSeasonInfo;
        rows?: RamadanRow[];
        settings?: RamadanSettingsData;
        paymentQrs?: RamadanPaymentQRItem[];
        categories?: RamadanDonationCategoryOption[];
      }>(response);

      if (!response.ok) {
        throw new Error(data.error || "Failed to load upcoming Ramadan");
      }

      const nextSettings = data.settings ?? EMPTY_RAMADAN_SETTINGS;
      setYear(data.year ?? null);
      setSeason(data.season ?? null);
      setRows(data.rows ?? []);
      setSettings(nextSettings);
      setPaymentQrs(
        mergePaymentQrSlots(data.paymentQrs ?? [], RAMADAN_QR_MAX_SLOTS),
      );
      setCategories(data.categories ?? []);
      setHasLoaded(true);

      if (!options?.silent) {
        toast.success("Ramadan timetable loaded");
      }
    } catch (error) {
      toast.error(
        error instanceof Error
          ? error.message
          : "Failed to load Ramadan timetable",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  async function handleLoad() {
    await loadData();
  }

  function updateRow(index: number, patch: Partial<RamadanRow>) {
    setRows((current) =>
      current.map((row, rowIndex) =>
        rowIndex === index ? { ...row, ...patch } : row,
      ),
    );
  }

  function updateSettings(patch: Partial<RamadanSettingsData>) {
    setSettings((current) => ({ ...current, ...patch }));
  }

  async function handleConfigChange(patch: {
    startDayOffset?: number;
    isThirtyDayMonth?: boolean;
    suhoorOffsetMinutes?: number;
  }) {
    setUpdatingConfig(true);
    try {
      const response = await fetch("/api/ramadan/upcoming", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await parseJsonResponse<{
        error?: string;
        year?: number;
        season?: UpcomingRamadanSeasonInfo;
        rows?: RamadanRow[];
        settings?: RamadanSettingsData;
      }>(response);

      if (!response.ok) {
        throw new Error(data.error || "Failed to update Ramadan settings");
      }

      if (data.year != null) setYear(data.year);
      if (data.season) setSeason(data.season);
      if (data.rows) setRows(data.rows);
      if (data.settings) setSettings(data.settings);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Update failed");
      await loadData({ silent: true });
    } finally {
      setUpdatingConfig(false);
    }
  }

  async function persistTimetable(options?: {
    successMessage?: string;
    settingsOverride?: Partial<RamadanSettingsData>;
    showToast?: boolean;
  }) {
    if (year == null) return;
    const payloadSettings = options?.settingsOverride
      ? { ...settings, ...options.settingsOverride }
      : settings;
    const response = await fetch("/api/ramadan/save", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        year,
        rows,
        settings: payloadSettings,
      }),
    });
    const data = await parseJsonResponse<{
      error?: string;
      rows?: RamadanRow[];
      settings?: RamadanSettingsData;
    }>(response);
    if (!response.ok) throw new Error(data.error || "Save failed");
    setRows(data.rows ?? rows);
    if (data.settings) {
      setSettings(data.settings);
    } else if (options?.settingsOverride) {
      setSettings((current) => ({ ...current, ...options.settingsOverride }));
    }
    if (options?.showToast !== false && options?.successMessage) {
      toast.success(options.successMessage);
    }
  }

  async function handleGenerateTimetable() {
    if (year == null) return;
    setGeneratingPdf(true);
    try {
      await persistTimetable({ showToast: false });
      const response = await fetch("/api/ramadan/pdf", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year }),
      });
      const pdfYear = season?.endDate.slice(0, 4) ?? String(year);
      const { filename } = await downloadPdfFromResponse(
        response,
        `ramadan-timetable-${pdfYear}.pdf`,
      );
      toast.success(`Ramadan timetable saved and downloaded as ${filename}.`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "PDF failed");
    } finally {
      setGeneratingPdf(false);
    }
  }

  async function handleSaveNotes(latestNotes: string) {
    if (year == null) return;
    setSavingNotes(true);
    try {
      await persistTimetable({
        successMessage: "Ramadan notes saved",
        settingsOverride: { notesMessage: latestNotes },
      });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Save failed");
    } finally {
      setSavingNotes(false);
    }
  }

  async function handleSaveQr() {
    if (year == null) return;
    setSavingQr(true);
    try {
      const response = await fetch("/api/ramadan/qr/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          year,
          qrSlotCount: RAMADAN_QR_MAX_SLOTS,
          items: paymentQrs,
        }),
      });
      const data = await parseJsonResponse<{
        error?: string;
        items?: RamadanPaymentQRItem[];
      }>(response);
      if (!response.ok) throw new Error(data.error || "Save failed");
      if (data.items) {
        setPaymentQrs(mergePaymentQrSlots(data.items, RAMADAN_QR_MAX_SLOTS));
      }
      toast.success("QR settings saved");
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Save failed");
    } finally {
      setSavingQr(false);
    }
  }

  const configDisabled = loading || updatingConfig || generatingPdf || applyingRules;

  async function handleApplyMosqueRules() {
    if (year == null) return;
    setApplyingRules(true);
    try {
      await persistTimetable({ showToast: false });
      const response = await fetch("/api/ramadan/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ year }),
      });
      const data = await parseJsonResponse<{
        error?: string;
        rows?: RamadanRow[];
      }>(response);
      if (!response.ok) {
        throw new Error(data.error || "Failed to apply mosque rules");
      }
      if (data.rows) setRows(data.rows);
      toast.success("Ramadan times regenerated from the mosque prayer rules");
    } catch (error) {
      toast.error(
        error instanceof Error ? error.message : "Failed to apply mosque rules",
      );
    } finally {
      setApplyingRules(false);
    }
  }

  function handleSuhoorOffsetChange(value: string) {
    const suhoorOffsetMinutes = normalizeRamadanSuhoorOffsetMinutes(value);
    updateSettings({ suhoorOffsetMinutes });
    setRows((current) =>
      current.map((row) => ({
        ...row,
        suhoorEnd: row.fajr
          ? formatRamadanTime(addMinutesToTime(row.fajr, -suhoorOffsetMinutes))
          : row.suhoorEnd,
      })),
    );
  }

  return (
    <div className="admin-prayer-times-tab-section space-y-6">
      <Tabs defaultValue="timetable" className="admin-prayer-times-tabs">
        <TabsList variant="line" className="admin-prayer-times-tabs-list">
          <TabsTrigger value="timetable">Timetable</TabsTrigger>
          <TabsTrigger value="notes">Add Message</TabsTrigger>
          <TabsTrigger value="qr">Add QR codes</TabsTrigger>
        </TabsList>

        <TabsContent
          value="timetable"
          className="admin-prayer-times-tab-content"
        >
          <div className="admin-ramadan-timetable-toolbar">
            {hasLoaded && season ? (
              <RamadanUpcomingSeasonPanel
                season={season}
                disabled={configDisabled}
                onConfigChange={handleConfigChange}
              />
            ) : (
              <p className="text-sm text-muted-foreground">No timetable loaded.</p>
            )}

            <div className="admin-ramadan-timetable-toolbar-actions">
              <Button
                type="button"
                variant="outline"
                className="admin-ramadan-load-button"
                disabled={loading || generatingPdf || updatingConfig}
                onClick={handleLoad}
              >
                {loading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-2 h-4 w-4" />
                )}
                Load
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!hasLoaded || rows.length === 0 || configDisabled}
                onClick={() => setEditingTimes((current) => !current)}
              >
                <Pencil className="mr-2 h-4 w-4" />
                {editingTimes ? "Done editing" : "Edit exceptions"}
              </Button>
              <Button
                type="button"
                variant="outline"
                disabled={!hasLoaded || year == null || configDisabled}
                onClick={() => void handleApplyMosqueRules()}
              >
                {applyingRules ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <RefreshCw className="mr-2 h-4 w-4" />
                )}
                Apply mosque rules
              </Button>
              <Button
                type="button"
                className="btn-gold admin-ramadan-generate-button"
                disabled={
                  !hasLoaded ||
                  rows.length === 0 ||
                  generatingPdf ||
                  loading ||
                  year == null
                }
                onClick={handleGenerateTimetable}
              >
                {generatingPdf ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <FileDown className="mr-2 h-4 w-4" />
                )}
                Download Ramadan Timetable
              </Button>
            </div>
          </div>

          {hasLoaded ? (
            <div className="admin-ramadan-rules-panel">
              <div className="admin-ramadan-upcoming-item">
                <Label htmlFor="ramadan-suhoor-offset">
                  Suhoor ends before Fajr
                </Label>
                <div className="admin-ramadan-upcoming-control-shell admin-ramadan-upcoming-start-value">
                  <Input
                    id="ramadan-suhoor-offset"
                    type="number"
                    min={RAMADAN_SUHOOR_OFFSET_MIN}
                    max={RAMADAN_SUHOOR_OFFSET_MAX}
                    value={settings.suhoorOffsetMinutes}
                    disabled={configDisabled}
                    onChange={(event) =>
                      handleSuhoorOffsetChange(event.target.value)
                    }
                    className="h-10 border-0 shadow-none"
                  />
                  <span className="pr-3 text-xs text-muted-foreground">min</span>
                </div>
              </div>
              <p className="text-sm text-muted-foreground">
                Daily Fajr, Sunrise, Dhuhr, Asr, Maghrib, and Isha follow the
                mosque prayer rules. Iftar follows Maghrib. Taraweeh follows
                Isha. Use Edit exceptions only for a single day that must differ.
              </p>
            </div>
          ) : null}

          <RamadanTable
            rows={rows}
            editable={editingTimes}
            onUpdateRow={updateRow}
          />
        </TabsContent>

        <TabsContent value="notes" className="admin-prayer-times-tab-content">
          <RamadanNotes
            value={settings.notesMessage}
            onChange={(value) => updateSettings({ notesMessage: value })}
            onSave={handleSaveNotes}
            saving={savingNotes}
            disabled={!hasLoaded || rows.length === 0}
            rowCount={rows.length}
            qrCount={paymentQrs.filter((item) => item.enabled && item.url).length}
          />
        </TabsContent>

        <TabsContent value="qr" className="admin-prayer-times-tab-content">
          <RamadanPaymentQR
            categories={categories}
            items={paymentQrs}
            onItemsChange={setPaymentQrs}
            onSave={handleSaveQr}
            saving={savingQr}
            disabled={!hasLoaded || rows.length === 0}
          />
        </TabsContent>
      </Tabs>
    </div>
  );
}
