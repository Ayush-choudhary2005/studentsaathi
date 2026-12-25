import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { getServerNowMs } from "@/lib/utils";
import { TestWindow, type QuestionWithUrl } from "./test-window";

export const metadata: Metadata = {
  title: "Mock Test",
};

export default async function TestAttemptPage({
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

  if (attempt.status === "submitted") {
    redirect(`/results/${attemptId}`);
  }

  const [testRes, questionsRes] = await Promise.all([
    supabase
      .from("tests")
      .select("id, title_en, title_hi")
      .eq("id", attempt.test_id)
      .single(),
    supabase
      .from("questions")
      .select("*")
      .eq("test_id", attempt.test_id)
      .order("position", { ascending: true }),
  ]);

  if (!testRes.data) {
    notFound();
  }

  const questions: QuestionWithUrl[] = (questionsRes.data ?? []).map((q) => ({
    ...q,
    imageUrl: q.image_path
      ? supabase.storage.from("question-images").getPublicUrl(q.image_path).data
          .publicUrl
      : null,
  }));

  const serverNowMs = getServerNowMs();

  return (
    <TestWindow
      attemptId={attempt.id}
      testTitleEn={testRes.data.title_en}
      testTitleHi={testRes.data.title_hi}
      questions={questions}
      initialAnswers={attempt.answers ?? {}}
      expiresAtIso={attempt.expires_at}
      serverNowMs={serverNowMs}
      initialLang={profile.preferred_language}
    />
  );
}
