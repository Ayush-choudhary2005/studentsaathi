import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { refreshContent } from "@/lib/content";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await context.params;
  const supabase = createAdminClient();

  const [{ data: test, error: testError }, { data: questions, error: qError }] = await Promise.all([
    supabase.from("tests").select("*").eq("id", id).single(),
    supabase
      .from("test_questions")
      .select("*")
      .eq("test_id", id)
      .order("question_order", { ascending: true }),
  ]);

  if (testError) {
    return NextResponse.json({ error: testError.message }, { status: 404 });
  }

  if (qError) {
    return NextResponse.json({ error: qError.message }, { status: 400 });
  }

  return NextResponse.json({ test, questions: questions ?? [] });
}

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
  if (typeof body?.title === "string") updates.title = body.title.trim();
  if (typeof body?.exam_category === "string") updates.exam_category = body.exam_category.trim();
  if ("description" in (body ?? {})) {
    updates.description =
      typeof body?.description === "string" ? body.description.trim() || null : null;
  }
  if (body?.duration_minutes !== undefined) updates.duration_minutes = Number(body.duration_minutes);
  if (body?.marks_per_question !== undefined)
    updates.marks_per_question = Number(body.marks_per_question);
  if (body?.negative_marking !== undefined) updates.negative_marking = Number(body.negative_marking);
  if (typeof body?.is_published === "boolean") updates.is_published = body.is_published;

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("tests")
    .update(updates)
    .eq("id", id)
    .select("*, test_questions(count)")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  refreshContent("tests");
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
  const { error } = await supabase.from("tests").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  refreshContent("tests");
  return NextResponse.json({ ok: true });
}
