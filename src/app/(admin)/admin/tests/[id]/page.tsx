import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { requireAdmin } from "@/lib/auth";
import { TestDetailManager } from "./test-detail-manager";
import type { QuestionWithAnswer } from "./question-form-dialog";

export const metadata: Metadata = {
  title: "Test Details",
};

export default async function AdminTestDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const { data: test } = await supabase
    .from("tests")
    .select("*")
    .eq("id", id)
    .single();

  if (!test) {
    notFound();
  }

  const [questionsRes, attemptsRes] = await Promise.all([
    supabase
      .from("questions")
      .select("*, answer_keys(correct_option, explanation_en, explanation_hi)")
      .eq("test_id", id)
      .order("position", { ascending: true }),
    supabase
      .from("attempts")
      .select("*", { count: "exact", head: true })
      .eq("test_id", id),
  ]);

  const questions: QuestionWithAnswer[] = (questionsRes.data ?? []).map(
    (q) => {
      const key = Array.isArray(q.answer_keys)
        ? q.answer_keys[0]
        : q.answer_keys;

      return {
        id: q.id,
        position: q.position,
        section: q.section,
        question_en: q.question_en,
        question_hi: q.question_hi,
        option_a_en: q.option_a_en,
        option_a_hi: q.option_a_hi,
        option_b_en: q.option_b_en,
        option_b_hi: q.option_b_hi,
        option_c_en: q.option_c_en,
        option_c_hi: q.option_c_hi,
        option_d_en: q.option_d_en,
        option_d_hi: q.option_d_hi,
        image_path: q.image_path,
        correct_option: key?.correct_option ?? "A",
        explanation_en: key?.explanation_en ?? "",
        explanation_hi: key?.explanation_hi ?? "",
      };
    }
  );

  return (
    <TestDetailManager
      test={test}
      questions={questions}
      attemptCount={attemptsRes.count ?? 0}
    />
  );
}
