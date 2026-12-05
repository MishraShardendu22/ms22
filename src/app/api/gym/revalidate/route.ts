import { revalidatePath, revalidateTag } from "next/cache";
import { type NextRequest, NextResponse } from "next/server";
import { GYM_CACHE_TAG } from "@/lib/gym";

/**
 * Refreshes the /gym page right after the training log changes.
 * Call it from a GitHub Action in the gym repository on push:
 *   curl -X POST https://<site>/api/gym/revalidate -H "Authorization: Bearer $REVALIDATION_SECRET"
 * Without this call the page still refreshes on its own every 30 minutes.
 */
export async function POST(req: NextRequest) {
  const secret = process.env.REVALIDATION_SECRET;
  if (!secret) {
    return NextResponse.json(
      { message: "Revalidation is not configured" },
      { status: 503 },
    );
  }
  const token = req.headers.get("authorization")?.replace(/^Bearer\s+/i, "");
  if (token !== secret) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 401 });
  }
  revalidateTag(GYM_CACHE_TAG, "max");
  revalidatePath("/gym");
  return NextResponse.json({
    revalidated: true,
    timestamp: new Date().toISOString(),
  });
}
