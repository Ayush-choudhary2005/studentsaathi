import Link from "next/link";
import { redirect } from "next/navigation";
import { LoadOlderLink } from "@/components/load-older-link";
import { getCurrentUser } from "@/lib/auth";
import { getPublishedTests, nextShow, parseShow } from "@/lib/content";
import { createClient } from "@/lib/supabase/server";

type AttemptRow = {
  test_id: string;
  score: number;
  max_score: number;
  submitted_at: string;
};

export default async function TestsPage({
  searchParams,
}: {
  searchParams: Promise<{ show?: string | string[] }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const show = parseShow((await searchParams).show);
  const supabase = await createClient();

  const [page, { data: attempts }] = await Promise.all([
    getPublishedTests(show).catch(() => null),
    supabase
      .from("test_attempts")
      .select("test_id, score, max_score, submitted_at")
      .eq("user_id", user.id)
      .order("submitted_at", { ascending: false }),
  ]);

  const latestAttemptByTest = new Map<string, AttemptRow>();
  for (const attempt of (attempts ?? []) as AttemptRow[]) {
    if (!latestAttemptByTest.has(attempt.test_id)) {
      latestAttemptByTest.set(attempt.test_id, attempt);
    }
  }

  const testList = page?.items ?? [];

  return (
    <div className="wrap">
      <div className="border-b border-rose pb-5">
        <h1 className="text-[2rem] leading-tight font-bold font-stretch-[82%]">Practice Tests</h1>
        <p className="mt-2 text-base text-soft">
          Timed MCQ tests with negative marking. Tests and questions are managed from the admin
          panel.
        </p>
      </div>

      {!page ? (
        <div className="mt-6 border border-rose bg-white p-6">
          <p className="text-base text-ink">
            Could not load tests. Make sure the latest database migration has been applied.
          </p>
        </div>
      ) : testList.length === 0 ? (
        <div className="mt-6 border border-rose bg-white p-6">
          <p className="text-base text-soft">No published tests available yet.</p>
        </div>
      ) : (
        <>
          <div className="mt-6 divide-y divide-rose border border-rose bg-white">
            {testList.map((test) => {
              const questionCount = test.test_questions?.[0]?.count ?? 0;
              const latestAttempt = latestAttemptByTest.get(test.id);

              return (
                <article
                  key={test.id}
                  className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between sm:gap-6"
                >
                  <div>
                    <span className="inline-block border border-rose bg-tint px-2 py-0.5 text-xs font-semibold uppercase tracking-wide text-ink">
                      {test.exam_category}
                    </span>
                    <h2 className="mt-2 text-xl font-bold font-stretch-[85%] text-ink">
                      {test.title}
                    </h2>
                    {test.description && (
                      <p className="mt-1 text-base text-soft">{test.description}</p>
                    )}
                    <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm text-soft">
                      <span>{questionCount} questions</span>
                      <span>{test.duration_minutes} mins</span>
                      <span>
                        +{Number(test.marks_per_question)} / -{Number(test.negative_marking)} marking
                      </span>
                      {latestAttempt && (
                        <span className="font-semibold text-pen">
                          Last score: {Number(latestAttempt.score)} / {Number(latestAttempt.max_score)}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0">
                    {questionCount > 0 ? (
                      <Link
                        href={`/portal/tests/${test.id}`}
                        className="inline-block bg-pen px-4 py-2 text-base font-semibold text-white transition-opacity hover:opacity-90"
                      >
                        {latestAttempt ? "Retake test" : "Start test"}
                      </Link>
                    ) : (
                      <span className="inline-block border border-rose px-4 py-2 text-sm text-soft">
                        No questions yet
                      </span>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
          <LoadOlderLink show={nextShow(show, page.hasMore)} />
        </>
      )}
    </div>
  );
}
