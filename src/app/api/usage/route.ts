import { NextRequest, NextResponse } from "next/server";
import { verifyBearerToken } from "@/lib/firebase-admin";
import { getUserDailyUsage } from "@/lib/quota";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(req: NextRequest) {
  try {
    const decoded = await verifyBearerToken(req.headers.get("authorization"));
    if (!decoded) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const usage = await getUserDailyUsage(decoded.uid);
    return NextResponse.json({ usage });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to fetch usage.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
