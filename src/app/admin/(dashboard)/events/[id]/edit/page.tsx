import { notFound, redirect } from "next/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { EventForm } from "@/components/admin/event-form";
import { getFreshSession, canManageEvents } from "@/lib/auth";
import { getEventRecordById } from "@/lib/queries";
import { getSiteContactSettings } from "@/lib/site-contact-settings";

interface AdminEditEventPageProps {
  params: { id: string };
}

export default async function AdminEditEventPage({ params }: AdminEditEventPageProps) {
  const session = await getFreshSession();

  if (!session || !canManageEvents(session)) {
    redirect("/admin");
  }

  const [event, site] = await Promise.all([
    getEventRecordById(params.id),
    getSiteContactSettings(),
  ]);

  if (!event) {
    notFound();
  }

  return (
    <div className="max-w-4xl">
      <h1 className="sr-only">Edit Event</h1>
      <Card>
        <CardHeader>
          <CardTitle className="font-heading">{event.title}</CardTitle>
        </CardHeader>
        <CardContent>
          <EventForm mode="edit" event={event} defaultLocation={site.address} />
        </CardContent>
      </Card>
    </div>
  );
}
