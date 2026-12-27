import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { sendContactAutoReply, sendContactEmail } from "@/lib/email";
import { nikahEnquirySchema } from "@/lib/validations";

function buildNikahMessage(data: {
  phone?: string | null;
  preferredDate?: string | null;
  message: string;
}) {
  const lines = [
    data.phone ? `Phone: ${data.phone}` : null,
    data.preferredDate?.trim() ? `Preferred date: ${data.preferredDate.trim()}` : null,
    data.message,
  ].filter(Boolean);

  return lines.join("\n");
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const validated = nikahEnquirySchema.parse(body);
    const subject = "Nikah enquiry";
    const message = buildNikahMessage(validated);

    await db.contactMessage.create({
      data: {
        name: validated.name,
        email: validated.email,
        phone: validated.phone?.trim() || null,
        subject,
        message,
        privacyConsentAt: new Date(),
      },
    });

    const payload = {
      name: validated.name,
      email: validated.email,
      subject,
      message,
    };

    const [staffNotified, autoReplySent] = await Promise.all([
      sendContactEmail(payload),
      sendContactAutoReply(payload),
    ]);

    if (!staffNotified) {
      console.warn(
        "[Nikah] Enquiry saved but staff notification email was not sent."
      );
    }

    if (!autoReplySent) {
      console.warn(
        "[Nikah] Enquiry saved but visitor auto-reply email was not sent."
      );
    }

    return NextResponse.json({
      success: true,
      emailSent: staffNotified && autoReplySent,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Invalid data";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
