import { redirect } from "next/navigation";
import { Card, CardContent } from "@/components/ui/card";
import { EventForm } from "@/components/admin/event-form";
import { getFreshSession, canManageEvents } from "@/lib/auth";
import { getSiteContactSettings } from "@/lib/site-contact-settings";

export default async function AdminNewEventPage() {
  const session = await getFreshSession();

  if (!session || !canManageEvents(session)) {
    redirect("/admin");
  }

  const site = await getSiteContactSettings();

  return (
    <div className="max-w-4xl">
      <h1 className="sr-only">Create Event</h1>
      <Card>
        <CardContent>
          <EventForm mode="create" defaultLocation={site.address} />
        </CardContent>
      </Card>
    </div>
  );
}

