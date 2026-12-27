import { NextResponse } from "next/server";
import { servePublicFile } from "@/lib/serve-public-file";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { filename: string } },
) {
  const filename = params.filename;
  if (!filename.toLowerCase().endsWith(".png")) {
    return new NextResponse("Not found", { status: 404 });
  }

  return servePublicFile(["flyers", filename]);
}
