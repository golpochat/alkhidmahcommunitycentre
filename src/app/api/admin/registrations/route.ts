import { NextRequest, NextResponse } from "next/server";
import { format } from "date-fns";
import { db } from "@/lib/db";
import { requirePermission, PERMISSIONS } from "@/lib/auth";
import { serializeRegistration } from "@/lib/classes";
import { serializeEventRegistration } from "@/lib/event-registrations";

function dateWhere(searchParams: URLSearchParams) {
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  if (!from && !to) return {};

  return {
    createdAt: {
      ...(from ? { gte: new Date(from) } : {}),
      ...(to ? { lte: new Date(`${to}T23:59:59`) } : {}),
    },
  };
}

async function loadRegistrations(searchParams: URLSearchParams) {
  const type = searchParams.get("type") || "all";
  const classId = searchParams.get("classId");
  const eventId = searchParams.get("eventId");
  const dates = dateWhere(searchParams);

  const [classRegistrations, eventRegistrations] = await Promise.all([
    type === "event"
      ? Promise.resolve([])
      : db.registration.findMany({
          where: {
            ...(classId && classId !== "all" ? { classId } : {}),
            ...dates,
          },
          include: {
            class: { select: { title: true, slug: true } },
          },
          orderBy: { createdAt: "desc" },
        }),
    type === "class"
      ? Promise.resolve([])
      : db.eventRegistration.findMany({
          where: {
            ...(eventId && eventId !== "all" ? { eventId } : {}),
            ...dates,
          },
          include: {
            event: { select: { title: true, slug: true } },
          },
          orderBy: { createdAt: "desc" },
        }),
  ]);

  return [
    ...classRegistrations.map((item) => ({
      ...serializeRegistration(item),
      type: "class" as const,
      programmeTitle: item.class.title,
    })),
    ...eventRegistrations.map((item) => ({
      ...serializeEventRegistration(item),
      type: "event" as const,
      programmeTitle: item.event.title,
    })),
  ].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function GET(request: NextRequest) {
  try {
    await requirePermission(PERMISSIONS.registrations.manage);
    const { searchParams } = new URL(request.url);
    return NextResponse.json(await loadRegistrations(searchParams));
  } catch (error) {
    const message = error instanceof Error ? error.message : "Failed";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await requirePermission(PERMISSIONS.registrations.manage);

    const { searchParams } = new URL(request.url);
    const registrations = await loadRegistrations(searchParams);

    const csv = [
      "Type,Name,Email,Phone,Programme,Notes,Date",
      ...registrations.map(
        (item) =>
          `"${item.type}","${item.name}","${item.email}","${item.phone || ""}","${item.programmeTitle}","${(item.notes || "").replace(/"/g, '""')}",${format(new Date(item.createdAt), "yyyy-MM-dd HH:mm")}`
      ),
    ].join("\n");

    return new NextResponse(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": 'attachment; filename="registrations.csv"',
      },
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Export failed";
    return NextResponse.json({ error: message }, { status: 401 });
  }
}
