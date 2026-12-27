import { EventsPageContent } from "@/components/events/events-page-content";
import { getAllEvents } from "@/lib/queries";
import { createPageMetadata } from "@/lib/metadata";
import { getSiteBranding } from "@/lib/site-branding";

export const dynamic = "force-dynamic";

export async function generateMetadata() {
  const branding = await getSiteBranding();
  return createPageMetadata(
    "Events",
    `View upcoming community, youth, sisters, and Ramadan events at ${branding.siteName}.`,
  );
}

export default async function EventsPage() {
  const events = await getAllEvents(true);
  return <EventsPageContent events={events} />;
}
