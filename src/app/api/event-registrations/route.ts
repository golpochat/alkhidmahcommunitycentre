import { NextRequest, NextResponse } from "next/server";
import { format } from "date-fns";
import { db } from "@/lib/db";
import {
  sendEventRegistrationAdminNotification,
  sendEventRegistrationConfirmation,
} from "@/lib/email";
import { serializeEventRegistration } from "@/lib/event-registrations";
import { eventRegistrationSchema } from "@/lib/validations";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = eventRegistrationSchema.parse(body);

    const event = await db.event.findUnique({ where: { id: validated.eventId } });
    if (!event || !event.published) {
      return NextResponse.json({ error: "Event not found" }, { status: 404 });
    }

    if (!event.registrationOpen) {
      return NextResponse.json(
        { error: "Registration is not open for this event" },
        { status: 400 }
      );
    }

    const closesAt = event.endAt ?? event.startAt;
    if (closesAt < new Date()) {
      return NextResponse.json(
        { error: "Registration for this event has closed" },
        { status: 400 }
      );
    }

    const registration = await db.eventRegistration.create({
      data: {
        eventId: validated.eventId,
        name: validated.name,
        email: validated.email,
        phone: validated.phone?.trim() || null,
        notes: validated.notes ?? null,
        privacyConsentAt: new Date(),
      },
      include: {
        event: { select: { title: true, slug: true } },
      },
    });

    try {
      await Promise.all([
        sendEventRegistrationConfirmation({
          name: validated.name,
          email: validated.email,
          eventTitle: event.title,
          eventStartAt: format(event.startAt, "EEEE, d MMMM yyyy HH:mm"),
        }),
        sendEventRegistrationAdminNotification({
          name: validated.name,
          email: validated.email,
          phone: validated.phone,
          notes: validated.notes,
          eventTitle: event.title,
        }),
      ]);
    } catch {
      console.warn("Event registration saved but email notification failed.");
    }

    return NextResponse.json(serializeEventRegistration(registration), {
      status: 201,
    });
  } catch (error) {
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Invalid data" },
      { status: 400 }
    );
  }
}
