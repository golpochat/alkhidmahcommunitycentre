"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  FITRAH_MAX_PEOPLE,
  FITRAH_MIN_PEOPLE,
  fitrahAmountEuros,
} from "@/lib/fitrah-shared";
import { formatDonationMoney } from "@/lib/donation-processing-fee";

interface DonationFitrahSelectorProps {
  peopleCount: number;
  rateCents: number;
  currency: string;
  disabled?: boolean;
  onPeopleCountChange: (count: number) => void;
}

export function DonationFitrahSelector({
  peopleCount,
  rateCents,
  currency,
  disabled = false,
  onPeopleCountChange,
}: DonationFitrahSelectorProps) {
  const safeCount = Number.isInteger(peopleCount)
    ? Math.min(FITRAH_MAX_PEOPLE, Math.max(FITRAH_MIN_PEOPLE, peopleCount))
    : FITRAH_MIN_PEOPLE;
  const rateEuros = rateCents / 100;
  const totalEuros = fitrahAmountEuros(safeCount, rateCents);

  function updateCount(next: number) {
    if (!Number.isFinite(next)) {
      onPeopleCountChange(FITRAH_MIN_PEOPLE);
      return;
    }
    onPeopleCountChange(
      Math.min(FITRAH_MAX_PEOPLE, Math.max(FITRAH_MIN_PEOPLE, Math.floor(next))),
    );
  }

  return (
    <div className="space-y-3">
      <Label htmlFor="fitrahPeopleCount">People</Label>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || safeCount <= FITRAH_MIN_PEOPLE}
          onClick={() => updateCount(safeCount - 1)}
          aria-label="Decrease people"
        >
          −
        </Button>
        <Input
          id="fitrahPeopleCount"
          type="number"
          min={FITRAH_MIN_PEOPLE}
          max={FITRAH_MAX_PEOPLE}
          step={1}
          value={safeCount}
          disabled={disabled}
          onChange={(event) => updateCount(Number(event.target.value))}
          className="w-24"
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={disabled || safeCount >= FITRAH_MAX_PEOPLE}
          onClick={() => updateCount(safeCount + 1)}
          aria-label="Increase people"
        >
          +
        </Button>
      </div>
      <p className="text-sm text-muted-foreground">
        {formatDonationMoney(rateEuros, currency)} × {safeCount} ={" "}
        <span className="font-medium text-foreground">
          {formatDonationMoney(totalEuros, currency)}
        </span>
      </p>
    </div>
  );
}
