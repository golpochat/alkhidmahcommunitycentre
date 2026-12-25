import {
  EID_DISPLAY_MESSAGE_ID,
  parseEidDisplayMessageBody,
} from "@/lib/eid-display-message";

interface EidDisplayMessageCardProps {
  id: string;
  title: string;
  body: string;
}

export function isEidDisplayMessage(id: string) {
  return id === EID_DISPLAY_MESSAGE_ID;
}

export function EidDisplayMessageCard({
  id,
  title,
  body,
}: EidDisplayMessageCardProps) {
  if (!isEidDisplayMessage(id)) return null;

  const parsed = parseEidDisplayMessageBody(body);
  const prayerCount = parsed?.prayers.length ?? 0;
  const density =
    prayerCount >= 5 ? "tight" : prayerCount >= 3 ? "compact" : "normal";

  return (
    <article
      className="display-eid-message"
      data-prayer-count={prayerCount}
      data-density={density}
    >
      <div className="display-eid-message-inner">
        <p className="display-eid-message-title">{title}</p>
        {parsed ? (
          <>
            <p className="display-eid-message-date">{parsed.dateLabel}</p>
            <div className="display-eid-message-prayers">
              {parsed.prayers.map((prayer) => (
                <div
                  key={`${prayer.label}-${prayer.time}`}
                  className="display-eid-message-prayer"
                >
                  <span className="display-eid-message-prayer-name">
                    {prayer.label}
                  </span>
                  <strong className="display-eid-message-prayer-time">
                    {prayer.time}
                  </strong>
                </div>
              ))}
            </div>
          </>
        ) : (
          <p className="display-eid-message-date">{body}</p>
        )}
      </div>
    </article>
  );
}
