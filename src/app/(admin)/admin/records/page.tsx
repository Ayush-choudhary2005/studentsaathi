import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import type { ExamCategory } from "@/lib/database.types";
import {
  RecordsManager,
  type AdminRecordRow,
  type TestOption,
} from "./records-manager";

export const metadata: Metadata = {
  title: "Student Records",
};

export default async function AdminRecordsPage() {
  const { supabase } = await requireAdmin();

  await supabase.rpc("finalize_expired_attempts");

  const [attemptsRes, testsRes] = await Promise.all([
    supabase
      .from("attempts")
      .select(
        "id, status, started_at, submitted_at, correct_count, wrong_count, skipped_count, score, max_score, test_id, profiles(username, full_name), tests(title_en, category)"
      )
      .order("started_at", { ascending: false }),
    supabase
      .from("tests")
      .select("id, title_en, category")
      .order("title_en", { ascending: true }),
  ]);

  const records: AdminRecordRow[] = (attemptsRes.data ?? []).map((row) => {
    const rawProfile = Array.isArray(row.profiles)
      ? row.profiles[0]
      : row.profiles;
    const profile = rawProfile as {
      username: string;
      full_name: string;
    } | null;

    const rawTest = Array.isArray(row.tests) ? row.tests[0] : row.tests;
    const test = rawTest as {
      title_en: string;
      category: ExamCategory;
    } | null;

    return {
      id: row.id,
      status: row.status,
      started_at: row.started_at,
      submitted_at: row.submitted_at,
      correct_count: row.correct_count,
      wrong_count: row.wrong_count,
      skipped_count: row.skipped_count,
      score: row.score,
      max_score: row.max_score,
      username: profile?.username ?? "unknown",
      full_name: profile?.full_name ?? "",
      test_id: row.test_id,
      test_title: test?.title_en ?? "Unknown test",
      category: test?.category ?? "ssc",
    };
  });

  const tests: TestOption[] = (testsRes.data ?? []).map((t) => ({
    id: t.id,
    title_en: t.title_en,
    category: t.category,
  }));

  return <RecordsManager records={records} tests={tests} />;
}
