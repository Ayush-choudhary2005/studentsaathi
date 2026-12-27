import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { refreshContent } from "@/lib/content";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ items: data ?? [] });
}

export async function POST(request: Request) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    board?: string;
    category?: string;
    title?: string;
    detail?: string;
    event_date?: string;
    status?: string;
    link_url?: string | null;
    is_published?: boolean;
  } | null;

  if (
    !body?.board?.trim() ||
    !body?.category?.trim() ||
    !body?.title?.trim() ||
    !body?.detail?.trim() ||
    !body?.event_date?.trim() ||
    !body?.status?.trim()
  ) {
    return NextResponse.json({ error: "All required notification fields must be filled." }, { status: 400 });
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("notifications")
    .insert({
      board: body.board.trim(),
      category: body.category.trim(),
      title: body.title.trim(),
      detail: body.detail.trim(),
      event_date: body.event_date.trim(),
      status: body.status.trim(),
      link_url: body.link_url?.trim() || null,
      is_published: body.is_published ?? true,
    })
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  refreshContent("notifications");
  return NextResponse.json({ item: data });
}
