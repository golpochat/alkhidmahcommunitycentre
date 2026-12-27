"use client";

import { useState } from "react";
import { Pencil } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  formatOpeningHoursDay,
  parseOpeningHours,
  serializeOpeningHours,
  validateOpeningHoursDay,
  type OpeningHoursDay,
} from "@/lib/opening-hours";
import {
  DEFAULT_SETTINGS,
  SETTING_KEYS,
  type SettingsMap,
  type SettingsUpdater,
} from "@/lib/settings";

interface OpeningHoursSettingsProps {
  settings: SettingsMap;
  setSettings: SettingsUpdater;
}

export function OpeningHoursSettings({
  settings,
  setSettings,
}: OpeningHoursSettingsProps) {
  const days = parseOpeningHours(
    settings[SETTING_KEYS.openingHours] ||
      DEFAULT_SETTINGS[SETTING_KEYS.openingHours],
  );
  const [dialogOpen, setDialogOpen] = useState(false);
  const [draft, setDraft] = useState<OpeningHoursDay | null>(null);

  function openEditDialog(day: OpeningHoursDay) {
    setDraft({ ...day });
    setDialogOpen(true);
  }

  function handleSaveDay(event: React.FormEvent) {
    event.preventDefault();
    if (!draft) return;

    const error = validateOpeningHoursDay(draft);
    if (error) {
      toast.error(error);
      return;
    }

    const nextDays = days.map((item) => (item.day === draft.day ? draft : item));
    setSettings({
      ...settings,
      [SETTING_KEYS.openingHours]: serializeOpeningHours(nextDays),
    });
    setDialogOpen(false);
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-heading">Opening Hours</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="admin-table-wrap">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Day</TableHead>
                <TableHead>Hours</TableHead>
                <TableHead className="admin-table-col-actions text-right">
                  Actions
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {days.map((day) => (
                <TableRow key={day.day}>
                  <TableCell className="admin-table-title-cell">{day.day}</TableCell>
                  <TableCell>{formatOpeningHoursDay(day)}</TableCell>
                  <TableCell className="admin-table-col-actions text-right">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      onClick={() => openEditDialog(day)}
                      aria-label={`Edit ${day.day} opening hours`}
                    >
                      <Pencil className="h-4 w-4 text-gold" />
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="space-y-2">
          <Label htmlFor={SETTING_KEYS.openingHoursNote} className="text-gold">
            Prayer Times Note
          </Label>
          <Input
            id={SETTING_KEYS.openingHoursNote}
            value={settings[SETTING_KEYS.openingHoursNote] || ""}
            onChange={(event) =>
              setSettings({
                ...settings,
                [SETTING_KEYS.openingHoursNote]: event.target.value,
              })
            }
            maxLength={120}
          />
        </div>
      </CardContent>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-lg">
          {draft ? (
            <form onSubmit={handleSaveDay}>
              <DialogHeader>
                <DialogTitle className="font-heading">
                  Edit {draft.day}
                </DialogTitle>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div className="flex items-center justify-between gap-3">
                  <Label htmlFor="opening-hours-closed">Closed</Label>
                  <Switch
                    id="opening-hours-closed"
                    checked={draft.closed}
                    onCheckedChange={(checked) =>
                      setDraft((current) =>
                        current ? { ...current, closed: Boolean(checked) } : current,
                      )
                    }
                  />
                </div>
                {!draft.closed ? (
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="opening-hours-open">Opens</Label>
                      <Input
                        id="opening-hours-open"
                        type="time"
                        value={draft.open}
                        onChange={(event) =>
                          setDraft((current) =>
                            current
                              ? { ...current, open: event.target.value }
                              : current,
                          )
                        }
                        required
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="opening-hours-close">Closes</Label>
                      <Input
                        id="opening-hours-close"
                        type="time"
                        value={draft.close}
                        onChange={(event) =>
                          setDraft((current) =>
                            current
                              ? { ...current, close: event.target.value }
                              : current,
                          )
                        }
                        required
                      />
                    </div>
                  </div>
                ) : null}
              </div>
              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                >
                  Cancel
                </Button>
                <Button type="submit" className="btn-gold">
                  Save Changes
                </Button>
              </DialogFooter>
            </form>
          ) : null}
        </DialogContent>
      </Dialog>
    </Card>
  );
}
