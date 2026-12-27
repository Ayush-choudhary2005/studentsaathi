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

export async function GET() {
  if (!(await isAdminAuthenticated())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("tests")
    .select("*, test_questions(count)")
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
    title?: string;
    exam_category?: string;
    description?: string | null;
    duration_minutes?: number;
    marks_per_question?: number;
    negative_marking?: number;
    is_published?: boolean;
    questions?: IncomingQuestion[];
  } | null;

  if (!body?.title?.trim() || !body?.exam_category?.trim()) {
    return NextResponse.json(
      { error: "Title and exam category are required." },
      { status: 400 },
    );
  }

  const duration = Number(body.duration_minutes ?? 10);
  const marks = Number(body.marks_per_question ?? 1);
  const negative = Number(body.negative_marking ?? 0.25);

  if (duration <= 0 || marks <= 0 || negative < 0) {
    return NextResponse.json({ error: "Invalid test duration or marking values." }, { status: 400 });
  }

  const incomingQuestions = Array.isArray(body.questions) ? body.questions : [];
  for (let i = 0; i < incomingQuestions.length; i += 1) {
    const q = incomingQuestions[i];
    if (
      !q?.question_text?.trim() ||
      !q?.option_a?.trim() ||
      !q?.option_b?.trim() ||
      !q?.option_c?.trim() ||
      !q?.option_d?.trim() ||
      !VALID_OPTIONS.has(String(q?.correct_option ?? "").toUpperCase())
    ) {
      return NextResponse.json(
        { error: `Staged question #${i + 1} is missing required fields or has an invalid option.` },
        { status: 400 },
      );
    }
  }

  const supabase = createAdminClient();
  const { data: createdTest, error: testError } = await supabase
    .from("tests")
    .insert({
      title: body.title.trim(),
      exam_category: body.exam_category.trim(),
      description: body.description?.trim() || null,
      duration_minutes: duration,
      marks_per_question: marks,
      negative_marking: negative,
      is_published: body.is_published ?? true,
    })
    .select("*, test_questions(count)")
    .single();

  if (testError || !createdTest) {
    return NextResponse.json({ error: testError?.message ?? "Could not create test." }, { status: 400 });
  }

  if (incomingQuestions.length > 0) {
    const rowsToInsert = incomingQuestions.map((q, index) => ({
      test_id: createdTest.id,
      question_order: index + 1,
      question_text: q.question_text!.trim(),
      question_text_hi: q.question_text_hi?.trim() || null,
      option_a: q.option_a!.trim(),
      option_b: q.option_b!.trim(),
      option_c: q.option_c!.trim(),
      option_d: q.option_d!.trim(),
      correct_option: q.correct_option!.toUpperCase(),
      explanation: q.explanation?.trim() || null,
    }));

    const { error: questionsError } = await supabase
      .from("test_questions")
      .insert(rowsToInsert);

    if (questionsError) {
      // Roll back the test if bulk question insert fails.
      await supabase.from("tests").delete().eq("id", createdTest.id);
      return NextResponse.json({ error: questionsError.message }, { status: 400 });
    }
  }

  refreshContent("tests");
  return NextResponse.json({ item: createdTest });
}
