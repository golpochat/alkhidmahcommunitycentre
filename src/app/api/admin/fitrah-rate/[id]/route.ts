import { NextRequest, NextResponse } from "next/server";
import { ZodError } from "zod";
import { canManageDonations, requireSession } from "@/lib/auth";
import {
  deleteFitrahRate,
  getCurrentFitrahYear,
  getFitrahRateCents,
  listFitrahRates,
  parseFitrahRateEuros,
  parseFitrahYear,
  updateFitrahRate,
} from "@/lib/fitrah";
import { fitrahRateSchema } from "@/lib/validations";

function serializeFitrahRate(item: {
  id: string;
  year: number;
  rateCents: number;
  createdAt: Date;
}) {
  return {
    id: item.id,
    year: item.year,
    rateCents: item.rateCents,
    rateEuros: item.rateCents / 100,
    createdAt: item.createdAt.toISOString(),
  };
}

function fitrahErrorResponse(error: unknown, fallback: string) {
  if (error instanceof ZodError) {
    return NextResponse.json(
      { error: error.issues[0]?.message ?? "Invalid data" },
      { status: 400 },
    );
  }

  const message = error instanceof Error ? error.message : fallback;
  const status =
    message === "Unauthorized"
      ? 401
      : message === "Forbidden"
        ? 403
        : message === "Fitrah rate not found"
          ? 404
          : 400;
  return NextResponse.json({ error: message }, { status });
}

async function listResponse() {
  const rates = await listFitrahRates();
  const rateCents = await getFitrahRateCents();

  return NextResponse.json({
    currentYear: getCurrentFitrahYear(),
    rateCents,
    rateEuros: rateCents / 100,
    rates: rates.map(serializeFitrahRate),
  });
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await requireSession();
    if (!canManageDonations(session)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const body = await request.json();
    const validated = fitrahRateSchema.parse(body);
    const year = parseFitrahYear(validated.year);
    const rateCents = parseFitrahRateEuros(validated.rateEuros);
    await updateFitrahRate(params.id, year, rateCents);
    return listResponse();
  } catch (error) {
    return fitrahErrorResponse(error, "Failed to update Fitrah rate");
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: { id: string } },
) {
  try {
    const session = await requireSession();
    if (!canManageDonations(session)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    await deleteFitrahRate(params.id);
    return listResponse();
  } catch (error) {
    return fitrahErrorResponse(error, "Failed to delete Fitrah rate");
  }
}
