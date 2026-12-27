import { NextResponse } from "next/server";
import { isAdminAuthenticated } from "@/lib/admin-auth";
import { refreshContent } from "@/lib/content";
import { createAdminClient } from "@/lib/supabase/admin";

type IncomingQuestion = {
  question_text?: string;
  question_text_hi?: string | null;
  option_a?: string;
  option_b?: string;
  option_c?: string;
  option_d?: string;
  correct_option?: string;
  explanation?: string | null;
};

const VALID_OPTIONS = new Set(["A", "B", "C", "D"]);

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id: testId } = await context.params;
  const body = (await request.json().catch(() => null)) as
    | (IncomingQuestion & { questions?: IncomingQuestion[] })
    | null;

  const list: IncomingQuestion[] = Array.isArray(body?.questions)
    ? body.questions
    : body
      ? [body]
      : [];

  if (list.length === 0) {
    return NextResponse.json({ error: "No questions provided." }, { status: 400 });
  }

  for (let i = 0; i < list.length; i += 1) {
    const q = list[i];
    if (
      !q?.question_text?.trim() ||
      !q?.option_a?.trim() ||
      !q?.option_b?.trim() ||
      !q?.option_c?.trim() ||
      !q?.option_d?.trim() ||
      !VALID_OPTIONS.has(String(q?.correct_option ?? "").toUpperCase())
    ) {
      return NextResponse.json(
        { error: `Question #${i + 1} is missing required fields or has an invalid correct option.` },
        { status: 400 },
      );
    }
  }

  const supabase = createAdminClient();
  const { data: lastRow } = await supabase
    .from("test_questions")
    .select("question_order")
    .eq("test_id", testId)
    .order("question_order", { ascending: false })
    .limit(1)
    .maybeSingle();

  const startOrder = (lastRow?.question_order ?? 0) + 1;

  const rowsToInsert = list.map((q, index) => ({
    test_id: testId,
    question_order: startOrder + index,
    question_text: q.question_text!.trim(),
    question_text_hi: q.question_text_hi?.trim() || null,
    option_a: q.option_a!.trim(),
    option_b: q.option_b!.trim(),
    option_c: q.option_c!.trim(),
    option_d: q.option_d!.trim(),
    correct_option: q.correct_option!.toUpperCase(),
    explanation: q.explanation?.trim() || null,
  }));

  const { data, error } = await supabase.from("test_questions").insert(rowsToInsert).select("*");

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  refreshContent("tests");
  return NextResponse.json({ items: data ?? [], item: data?.[0] ?? null });
}
