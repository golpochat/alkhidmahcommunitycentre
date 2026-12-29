import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { measureRamadanNotesCapacity } from "@/lib/ramadan-pdf";
import { requireTimetableAdmin } from "@/lib/timetable-api-auth";

const capacitySchema = z.object({
  notes: z.string(),
  qrCount: z.number().int().min(0).max(6),
  rowCount: z.number().int().min(1).max(32),
});

export async function POST(request: NextRequest) {
  const auth = await requireTimetableAdmin();
  if (auth.error) return auth.error;

  try {
    const body = capacitySchema.parse(await request.json());
    const capacity = await measureRamadanNotesCapacity(body);
    return NextResponse.json(capacity);
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to measure notes capacity";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
