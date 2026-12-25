import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { ReviewView, type ReviewQuestion } from "./review-view";

export const metadata: Metadata = {
  title: "Test Review",
};

export default async function ResultDetailPage({
  params,
}: {
  params: Promise<{ attemptId: string }>;
}) {
  const { attemptId } = await params;
  const { supabase, profile } = await requireUser();

  await supabase.rpc("finalize_expired_attempts");

  const { data: attempt } = await supabase
    .from("attempts")
    .select("*")
    .eq("id", attemptId)
    .single();

  if (!attempt) {
    notFound();
  }

  if (attempt.status === "in_progress") {
    redirect(`/test/${attemptId}`);
  }

  const [testRes, questionsRes] = await Promise.all([
    supabase.from("tests").select("*").eq("id", attempt.test_id).single(),
    supabase
      .from("questions")
      .select("*, answer_keys(correct_option, explanation_en, explanation_hi)")
      .eq("test_id", attempt.test_id)
      .order("position", { ascending: true }),
  ]);

  if (!testRes.data) {
    notFound();
  }

  const questions: ReviewQuestion[] = (questionsRes.data ?? []).map((q) => {
    const key = Array.isArray(q.answer_keys)
      ? q.answer_keys[0]
      : q.answer_keys;

    return {
      ...q,
      imageUrl: q.image_path
        ? supabase.storage.from("question-images").getPublicUrl(q.image_path)
            .data.publicUrl
        : null,
      correct_option: key?.correct_option ?? "A",
      explanation_en: key?.explanation_en ?? "",
      explanation_hi: key?.explanation_hi ?? "",
    };
  });

  return (
    <ReviewView
      attempt={attempt}
      test={testRes.data}
      questions={questions}
      initialLang={profile.preferred_language}
    />
  );
}
