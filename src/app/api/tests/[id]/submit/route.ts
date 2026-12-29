import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

type OptionKey = "A" | "B" | "C" | "D";

const VALID_OPTIONS = new Set<OptionKey>(["A", "B", "C", "D"]);

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id: testId } = await context.params;
  const supabase = await createClient();
  // Students cannot read answers or save attempts themselves, so the server does both.
  const admin = createAdminClient();

  // The auth check and the lookup are independent; nothing is returned unless the user is valid.
  const [
    {
      data: { user },
    },
    { data: test, error: testError },
    body,
  ] = await Promise.all([
    supabase.auth.getUser(),
    admin
      .from("tests")
      .select(
        "id, marks_per_question, negative_marking, duration_minutes, test_questions(id, correct_option, explanation)",
      )
      .eq("id", testId)
      .eq("is_published", true)
      .maybeSingle(),
    request.json().catch(() => null) as Promise<{
      answers?: Record<string, string>;
      timeTakenSeconds?: number;
    } | null>,
  ]);

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (testError || !test) {
    return NextResponse.json({ error: "Test not found." }, { status: 404 });
  }

  const questions = test.test_questions;
  if (questions.length === 0) {
    return NextResponse.json({ error: "No questions found for this test." }, { status: 400 });
  }

  const submittedAnswers = body?.answers ?? {};
  const cleanAnswers: Record<string, OptionKey> = {};
  const marksPerQuestion = Number(test.marks_per_question);
  const negativeMarking = Number(test.negative_marking);

  let correctCount = 0;
  let wrongCount = 0;
  let unattemptedCount = 0;

  const review: Record<
    string,
    { selected: OptionKey | null; correctOption: OptionKey; explanation: string | null }
  > = {};

  for (const question of questions) {
    const raw = submittedAnswers[question.id];
    const selected = VALID_OPTIONS.has(raw as OptionKey) ? (raw as OptionKey) : null;
    const correctOption = question.correct_option as OptionKey;

    if (!selected) {
      unattemptedCount += 1;
    } else if (selected === correctOption) {
      correctCount += 1;
      cleanAnswers[question.id] = selected;
    } else {
      wrongCount += 1;
      cleanAnswers[question.id] = selected;
    }

    review[question.id] = {
      selected,
      correctOption,
      explanation: question.explanation,
    };
  }

  const score = Number(
    (correctCount * marksPerQuestion - wrongCount * negativeMarking).toFixed(2),
  );
  const maxScore = Number((questions.length * marksPerQuestion).toFixed(2));
  const maxSeconds = test.duration_minutes * 60;
  const rawTime = Math.round(Number(body?.timeTakenSeconds ?? 0));
  const timeTakenSeconds = Math.max(0, Math.min(rawTime, maxSeconds));

  const { data: attempt, error: insertError } = await admin
    .from("test_attempts")
    .insert({
      test_id: testId,
      user_id: user.id,
      answers: cleanAnswers,
      total_questions: questions.length,
      correct_count: correctCount,
      wrong_count: wrongCount,
      unattempted_count: unattemptedCount,
      score,
      max_score: maxScore,
      time_taken_seconds: timeTakenSeconds,
    })
    .select("id, submitted_at")
    .single();

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 400 });
  }

  return NextResponse.json({
    attemptId: attempt.id,
    submittedAt: attempt.submitted_at,
    totalQuestions: questions.length,
    correctCount,
    wrongCount,
    unattemptedCount,
    score,
    maxScore,
    timeTakenSeconds,
    review,
  });
}
