import { NextResponse } from "next/server";
import { refreshContent } from "@/lib/content";
import { syncNotices } from "@/lib/notice-sync";

export const maxDuration = 60;

/** Called once a day by Vercel Cron (vercel.json), which sends CRON_SECRET by itself. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const report = await syncNotices();
  refreshContent("notifications");
  const failed = Object.values(report).some((result) => "error" in result);
  return NextResponse.json({ report }, { status: failed ? 502 : 200 });
}
