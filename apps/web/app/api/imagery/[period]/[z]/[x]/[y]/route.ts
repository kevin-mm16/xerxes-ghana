import { datedImageryResponse, type DatedTileParams } from "@/services/dated-imagery-proxy";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<DatedTileParams> },
) {
  return datedImageryResponse(request, await context.params);
}
