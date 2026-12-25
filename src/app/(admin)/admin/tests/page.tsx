import type { Metadata } from "next";
import { requireAdmin } from "@/lib/auth";
import { TestsManager } from "./tests-manager";

export const metadata: Metadata = {
  title: "Manage Tests",
};

export default async function AdminTestsPage() {
  const { supabase } = await requireAdmin();

  const [testsRes, attemptsRes] = await Promise.all([
    supabase
      .from("tests")
      .select("*")
      .order("created_at", { ascending: false }),
    supabase.from("attempts").select("test_id"),
  ]);

  const attemptCounts = new Map<string, number>();
  for (const row of attemptsRes.data ?? []) {
    attemptCounts.set(row.test_id, (attemptCounts.get(row.test_id) ?? 0) + 1);
  }

  const tests = (testsRes.data ?? []).map((test) => ({
    ...test,
    attemptCount: attemptCounts.get(test.id) ?? 0,
  }));

  return <TestsManager tests={tests} />;
}
