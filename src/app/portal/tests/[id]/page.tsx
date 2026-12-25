import { notFound } from "next/navigation";
import { TestRunner, type TestMeta, type TestQuestionItem } from "@/components/test-runner";
import { createClient } from "@/lib/supabase/server";

export default async function TakeTestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: test } = await supabase
    .from("tests")
    .select("id, title, exam_category, duration_minutes, marks_per_question, negative_marking")
    .eq("id", id)
    .eq("is_published", true)
    .maybeSingle();

  if (!test) {
    notFound();
  }

  const { data: questions } = await supabase
    .from("test_questions")
    .select(
      "id, question_order, question_text, question_text_hi, option_a, option_b, option_c, option_d",
    )
    .eq("test_id", id)
    .order("question_order", { ascending: true });

  if (!questions || questions.length === 0) {
    notFound();
  }

  const testMeta: TestMeta = {
    id: test.id,
    title: test.title,
    exam_category: test.exam_category,
    duration_minutes: test.duration_minutes,
    marks_per_question: Number(test.marks_per_question),
    negative_marking: Number(test.negative_marking),
  };

  return (
    <div className="wrap">
      <TestRunner test={testMeta} questions={questions as TestQuestionItem[]} />
    </div>
  );
}
