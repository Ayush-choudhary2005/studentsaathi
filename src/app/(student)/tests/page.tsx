import type { Metadata } from "next";
import { requireUser } from "@/lib/auth";
import { TestsBrowser, type StudentTestItem } from "./tests-browser";

export const metadata: Metadata = {
  title: "Mock Tests",
};

export default async function StudentTestsPage() {
  const { supabase, user, profile } = await requireUser();

  await supabase.rpc("finalize_expired_attempts");

  const [testsRes, attemptsRes] = await Promise.all([
    supabase
      .from("tests")
      .select("*")
      .eq("is_published", true)
      .order("created_at", { ascending: false }),
    supabase
      .from("attempts")
      .select("id, test_id, status, score, max_score, started_at")
      .eq("user_id", user.id)
      .order("started_at", { ascending: false }),
  ]);

  const attempts = attemptsRes.data ?? [];

  const tests: StudentTestItem[] = (testsRes.data ?? []).map((test) => {
    const forTest = attempts.filter((a) => a.test_id === test.id);
    const open = forTest.find((a) => a.status === "in_progress");
    const submitted = forTest.filter((a) => a.status === "submitted");
    const latest = submitted[0];

    return {
      ...test,
      openAttemptId: open?.id ?? null,
      completedCount: submitted.length,
      latestScore: latest?.score ?? null,
      latestMaxScore: latest?.max_score ?? null,
    };
  });

  return (
    <TestsBrowser tests={tests} initialLang={profile.preferred_language} />
  );
}
