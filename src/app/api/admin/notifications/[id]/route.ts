import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { refreshContent } from "@/lib/content";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  const updates: Record<string, unknown> = {};
  if (typeof body?.board === "string") updates.board = body.board.trim();
  if (typeof body?.category === "string") updates.category = body.category.trim();
  if (typeof body?.title === "string") updates.title = body.title.trim();
  if (typeof body?.detail === "string") updates.detail = body.detail.trim();
  if (typeof body?.event_date === "string") updates.event_date = body.event_date.trim();
  if (typeof body?.status === "string") updates.status = body.status.trim();
  if ("link_url" in (body ?? {})) {
    updates.link_url = typeof body?.link_url === "string" ? body.link_url.trim() || null : null;
  }
  if (typeof body?.is_published === "boolean") updates.is_published = body.is_published;

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("notifications")
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  refreshContent("notifications");
  return NextResponse.json({ item: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = createAdminClient();
  const { error } = await supabase.from("notifications").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  refreshContent("notifications");
  return NextResponse.json({ ok: true });
}
