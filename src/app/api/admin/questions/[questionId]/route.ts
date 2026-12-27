import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { refreshContent } from "@/lib/content";
import { createAdminClient } from "@/lib/supabase/admin";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ questionId: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { questionId } = await context.params;
  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;

  const updates: Record<string, unknown> = {};
  if (typeof body?.question_text === "string") updates.question_text = body.question_text.trim();
  if ("question_text_hi" in (body ?? {})) {
    updates.question_text_hi =
      typeof body?.question_text_hi === "string" ? body.question_text_hi.trim() || null : null;
  }
  if (typeof body?.option_a === "string") updates.option_a = body.option_a.trim();
  if (typeof body?.option_b === "string") updates.option_b = body.option_b.trim();
  if (typeof body?.option_c === "string") updates.option_c = body.option_c.trim();
  if (typeof body?.option_d === "string") updates.option_d = body.option_d.trim();
  if (typeof body?.correct_option === "string") updates.correct_option = body.correct_option;
  if ("explanation" in (body ?? {})) {
    updates.explanation =
      typeof body?.explanation === "string" ? body.explanation.trim() || null : null;
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("test_questions")
    .update(updates)
    .eq("id", questionId)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  refreshContent("tests");
  return NextResponse.json({ item: data });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ questionId: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { questionId } = await context.params;
  const supabase = createAdminClient();
  const { error } = await supabase.from("test_questions").delete().eq("id", questionId);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  refreshContent("tests");
  return NextResponse.json({ ok: true });
}
