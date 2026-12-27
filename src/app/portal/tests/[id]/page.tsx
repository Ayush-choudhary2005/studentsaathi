import { notFound, redirect } from "next/navigation";
import { TestRunner, type TestMeta } from "@/components/test-runner";
import { getCurrentUser } from "@/lib/auth";
import { getPublishedTest } from "@/lib/content";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;

export default async function TakeTestPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) redirect("/login");

  const { id } = await params;
  const test = UUID.test(id) ? await getPublishedTest(id).catch(() => null) : null;

  if (!test || test.test_questions.length === 0) {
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
      <TestRunner test={testMeta} questions={test.test_questions} />
    </div>
  );
}
