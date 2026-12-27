export interface SerializedEventRegistration {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  notes: string | null;
  eventId: string;
  eventTitle: string;
  eventSlug: string;
  createdAt: string;
}

export function serializeEventRegistration(registration: {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  notes: string | null;
  eventId: string;
  createdAt: Date;
  event: { title: string; slug: string };
}): SerializedEventRegistration {
  return {
    id: registration.id,
    name: registration.name,
    email: registration.email,
    phone: registration.phone,
    notes: registration.notes,
    eventId: registration.eventId,
    eventTitle: registration.event.title,
    eventSlug: registration.event.slug,
    createdAt: registration.createdAt.toISOString(),
  };
}
