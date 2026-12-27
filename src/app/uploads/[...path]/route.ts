import { servePublicFile } from "@/lib/serve-public-file";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: { path: string[] } },
) {
  return servePublicFile(["uploads", ...(params.path ?? [])]);
}
