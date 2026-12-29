import {
  formatJamaahLabel,
  formatPrayerTime24h,
} from "@/lib/prayer-times-client";

interface JumuahSlotDisplay {
  index: number;
  adhan: string | null;
  iqama: string | null;
}

interface JumuahCardProps {
  slots: JumuahSlotDisplay[];
  isNext?: boolean;
  isActive?: boolean;
}

export function JumuahCard({ slots, isNext, isActive }: JumuahCardProps) {
  return (
    <article
      className={`display-prayer-card display-jumuah-card${slots.length >= 3 ? " display-jumuah-card-compact" : ""}${isNext ? " display-prayer-card-next" : ""}${isActive ? " display-prayer-card-active" : ""}`}
      data-slot-count={slots.length}
    >
      {isActive || isNext ? (
        <span className="display-prayer-card-status">
          {isActive ? "Now" : "Next"}
        </span>
      ) : null}
      <h3 className="display-jumuah-card-heading">
        {slots.length > 1 ? "Jumu'ah Prayers" : "Jumu'ah Prayer"}
      </h3>
      <ul className="display-jumuah-card-list">
        {slots.map((slot) => (
          <li key={slot.index} className="display-jumuah-card-row">
            {formatJamaahLabel(slot.index, slots.length)} —{" "}
            {formatPrayerTime24h(slot.iqama ?? slot.adhan)}
          </li>
        ))}
      </ul>
    </article>
  );
}
