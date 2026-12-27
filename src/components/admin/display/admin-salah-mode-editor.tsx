"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type { SalahModeSettings } from "@/lib/display-salah-mode";

interface AdminSalahModeEditorProps {
  value: SalahModeSettings;
  onChange: (value: SalahModeSettings) => void;
}

const DURATION_FIELDS: Array<{
  key: keyof SalahModeSettings["durations"];
  label: string;
}> = [
  { key: "fajr", label: "Fajr (minutes)" },
  { key: "dhuhr", label: "Dhuhr (minutes)" },
  { key: "asr", label: "Asr (minutes)" },
  { key: "maghrib", label: "Maghrib (minutes)" },
  { key: "isha", label: "Isha (minutes)" },
  { key: "jumuah", label: "Jumu'ah / Eid (minutes)" },
  { key: "ramadanIsha", label: "Ramadan Isha + Taraweeh (minutes)" },
];

export function AdminSalahModeEditor({
  value,
  onChange,
}: AdminSalahModeEditorProps) {
  return (
    <div className="admin-salah-mode-editor space-y-4">
      <div>
        <Label>Salah Mode</Label>
        <p className="mt-1 text-sm text-muted-foreground">
          The TV blacks out automatically at Iqama, then returns when the
          selected time ends. Staff can restore the screen early by holding
          anywhere on the black display for 2 seconds.
        </p>
      </div>

      <label className="admin-display-checkbox-row">
        <Checkbox
          checked={value.enabled}
          onCheckedChange={(checked) =>
            onChange({ ...value, enabled: checked === true })
          }
        />
        <span>Turn on Salah Mode automatically</span>
      </label>

      <div className="space-y-2 max-w-xs">
        <Label htmlFor="salah-delay">Delay after Iqama (minutes)</Label>
        <Input
          id="salah-delay"
          type="number"
          min={0}
          max={15}
          value={value.startDelayMinutes}
          onChange={(event) =>
            onChange({
              ...value,
              startDelayMinutes: Number(event.target.value),
            })
          }
        />
      </div>

      <div className="admin-salah-mode-duration-grid">
        {DURATION_FIELDS.map((field) => (
          <div key={field.key} className="space-y-2">
            <Label htmlFor={`salah-${field.key}`}>{field.label}</Label>
            <Input
              id={`salah-${field.key}`}
              type="number"
              min={1}
              max={180}
              value={value.durations[field.key]}
              onChange={(event) =>
                onChange({
                  ...value,
                  durations: {
                    ...value.durations,
                    [field.key]: Number(event.target.value),
                  },
                })
              }
            />
          </div>
        ))}
      </div>
    </div>
  );
}
