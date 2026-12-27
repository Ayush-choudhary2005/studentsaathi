"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

export type TestQuestionItem = {
  id: string;
  question_order: number;
  question_text: string;
  question_text_hi: string | null;
  option_a: string;
  option_b: string;
  option_c: string;
  option_d: string;
};

export type TestMeta = {
  id: string;
  title: string;
  exam_category: string;
  duration_minutes: number;
  marks_per_question: number;
  negative_marking: number;
};

type OptionKey = "A" | "B" | "C" | "D";

type SubmitResult = {
  attemptId: string;
  totalQuestions: number;
  correctCount: number;
  wrongCount: number;
  unattemptedCount: number;
  score: number;
  maxScore: number;
  timeTakenSeconds: number;
  review: Record<
    string,
    { selected: OptionKey | null; correctOption: OptionKey; explanation: string | null }
  >;
};

const OPTION_KEYS: OptionKey[] = ["A", "B", "C", "D"];

function formatSeconds(totalSeconds: number) {
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function getOptionText(question: TestQuestionItem, key: OptionKey) {
  const map: Record<OptionKey, string> = {
    A: question.option_a,
    B: question.option_b,
    C: question.option_c,
    D: question.option_d,
  };
  return map[key];
}

export function TestRunner({
  test,
  questions,
}: {
  test: TestMeta;
  questions: TestQuestionItem[];
}) {
  const router = useRouter();
  const totalSeconds = test.duration_minutes * 60;
  const [currentIndex, setCurrentIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, OptionKey>>({});
  const [secondsLeft, setSecondsLeft] = useState(totalSeconds);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<SubmitResult | null>(null);

  const submittedRef = useRef(false);
  const answersRef = useRef(answers);
  const secondsLeftRef = useRef(secondsLeft);

  useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  useEffect(() => {
    secondsLeftRef.current = secondsLeft;
  }, [secondsLeft]);

  const submitTest = useCallback(async () => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    setSubmitting(true);
    setError(null);

    const timeTakenSeconds = Math.max(0, totalSeconds - secondsLeftRef.current);

    const response = await fetch(`/api/tests/${test.id}/submit`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        answers: answersRef.current,
        timeTakenSeconds,
      }),
    });

    const data = (await response.json().catch(() => null)) as
      | (SubmitResult & { error?: string })
      | null;

    if (!response.ok || !data) {
      submittedRef.current = false;
      setError(data?.error ?? "Could not submit test. Please try again.");
      setSubmitting(false);
      return;
    }

    setResult(data);
    setSubmitting(false);
    // Drop prefetched pages so the tests list shows this new score.
    router.refresh();
  }, [router, test.id, totalSeconds]);

  useEffect(() => {
    if (result) return;

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          void submitTest();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [result, submitTest]);

  function handleReset() {
    submittedRef.current = false;
    setAnswers({});
    setCurrentIndex(0);
    setSecondsLeft(totalSeconds);
    setResult(null);
    setError(null);
  }

  if (result) {
    return (
      <div className="space-y-6">
        <div className="border border-rose bg-white p-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-rose pb-4">
            <div>
              <span className="inline-block border border-rose bg-tint px-2 py-0.5 text-xs font-semibold uppercase tracking-wide">
                {test.exam_category}
              </span>
              <h1 className="mt-2 text-[1.8rem] leading-tight font-bold font-stretch-[82%]">
                {test.title} — Result
              </h1>
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={handleReset}
                className="cursor-pointer border border-rose bg-white px-4 py-2 text-base font-semibold text-ink hover:border-pen hover:text-pen"
              >
                Retake test
              </button>
              <Link
                href="/portal/tests"
                className="bg-pen px-4 py-2 text-base font-semibold text-white hover:opacity-90"
              >
                All tests
              </Link>
            </div>
          </div>

          <dl className="mt-5 grid grid-cols-2 gap-4 sm:grid-cols-5">
            <div className="border border-rose bg-tint p-3.5">
              <dt className="text-sm text-soft">Score</dt>
              <dd className="mt-1 text-xl font-bold text-pen">
                {result.score} / {result.maxScore}
              </dd>
            </div>
            <div className="border border-rose p-3.5">
              <dt className="text-sm text-soft">Correct</dt>
              <dd className="mt-1 text-xl font-bold text-ink">{result.correctCount}</dd>
            </div>
            <div className="border border-rose p-3.5">
              <dt className="text-sm text-soft">Wrong</dt>
              <dd className="mt-1 text-xl font-bold text-rose">{result.wrongCount}</dd>
            </div>
            <div className="border border-rose p-3.5">
              <dt className="text-sm text-soft">Unattempted</dt>
              <dd className="mt-1 text-xl font-bold text-soft">{result.unattemptedCount}</dd>
            </div>
            <div className="border border-rose p-3.5">
              <dt className="text-sm text-soft">Time taken</dt>
              <dd className="mt-1 text-xl font-bold text-ink">
                {formatSeconds(result.timeTakenSeconds)}
              </dd>
            </div>
          </dl>
        </div>

        <div className="divide-y divide-rose border border-rose bg-white">
          {questions.map((q, index) => {
            const item = result.review[q.id];
            const isCorrect = item?.selected === item?.correctOption;

            return (
              <div key={q.id} className="p-5 sm:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 text-sm font-semibold">
                  <span>Question {index + 1}</span>
                  <span
                    className={
                      !item?.selected
                        ? "text-soft"
                        : isCorrect
                          ? "text-pen"
                          : "text-rose"
                    }
                  >
                    {!item?.selected
                      ? "Unattempted (0)"
                      : isCorrect
                        ? `Correct (+${test.marks_per_question})`
                        : `Wrong (-${test.negative_marking})`}
                  </span>
                </div>

                <p className="mt-2 font-medium text-ink">{q.question_text}</p>
                {q.question_text_hi && (
                  <p lang="hi" className="mt-1 text-base text-soft">
                    {q.question_text_hi}
                  </p>
                )}

                <ul className="mt-4 grid gap-2 sm:grid-cols-2">
                  {OPTION_KEYS.map((key) => {
                    const isRight = key === item?.correctOption;
                    const isChosen = key === item?.selected;

                    return (
                      <li
                        key={key}
                        className={`flex items-center gap-2.5 border px-3 py-2 text-base ${
                          isRight
                            ? "border-pen bg-tint font-semibold text-pen"
                            : isChosen
                              ? "border-rose bg-tint text-rose"
                              : "border-rose/50 text-ink"
                        }`}
                      >
                        <span className="font-bold">{key}.</span>
                        <span>{getOptionText(q, key)}</span>
                      </li>
                    );
                  })}
                </ul>

                {item?.explanation && (
                  <p className="mt-3 border-t border-rose/60 pt-3 text-sm text-soft">
                    {item.explanation}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  const currentQuestion = questions[currentIndex];
  const selectedOption = answers[currentQuestion.id];
  const answeredCount = Object.keys(answers).length;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border border-rose bg-white p-4 sm:p-5">
        <div>
          <span className="inline-block border border-rose bg-tint px-2 py-0.5 text-xs font-semibold uppercase tracking-wide">
            {test.exam_category}
          </span>
          <h1 className="mt-1.5 text-xl font-bold font-stretch-[85%] sm:text-2xl">
            {test.title}
          </h1>
          <p className="mt-1 text-sm text-soft">
            +{test.marks_per_question} for correct · -{test.negative_marking} negative marking ·{" "}
            {answeredCount}/{questions.length} answered
          </p>
        </div>

        <div className="flex items-center gap-4">
          <div className="border border-rose px-3.5 py-1.5 text-center">
            <span className="block text-xs text-soft">Time left</span>
            <span
              className={`font-mono text-lg font-bold ${
                secondsLeft <= 60 ? "text-rose" : "text-ink"
              }`}
            >
              {formatSeconds(secondsLeft)}
            </span>
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => void submitTest()}
            className="cursor-pointer bg-pen px-4 py-2 text-base font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {submitting ? "Submitting..." : "Submit test"}
          </button>
        </div>
      </div>

      {error && (
        <p role="alert" className="border border-rose bg-white px-4 py-3 text-base text-rose">
          {error}
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-[1fr_240px]">
        <section className="border border-rose bg-white p-5 sm:p-7">
          <div className="flex items-center justify-between border-b border-rose pb-3 text-sm font-semibold text-soft">
            <span>
              Question {currentIndex + 1} of {questions.length}
            </span>
            {selectedOption && (
              <button
                type="button"
                onClick={() =>
                  setAnswers((prev) => {
                    const next = { ...prev };
                    delete next[currentQuestion.id];
                    return next;
                  })
                }
                className="cursor-pointer text-rose underline underline-offset-4"
              >
                Clear response
              </button>
            )}
          </div>

          <p className="mt-5 text-lg font-medium text-ink">{currentQuestion.question_text}</p>
          {currentQuestion.question_text_hi && (
            <p lang="hi" className="mt-2.5 text-base text-soft">
              {currentQuestion.question_text_hi}
            </p>
          )}

          <div className="mt-6 space-y-3">
            {OPTION_KEYS.map((key) => {
              const active = selectedOption === key;
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() =>
                    setAnswers((prev) => ({
                      ...prev,
                      [currentQuestion.id]: key,
                    }))
                  }
                  aria-pressed={active}
                  className={`flex w-full cursor-pointer items-center gap-3.5 border px-4 py-3 text-left text-base transition-colors ${
                    active
                      ? "border-pen bg-tint font-semibold text-pen"
                      : "border-rose bg-white text-ink hover:border-pen"
                  }`}
                >
                  <span
                    className={`grid size-7 flex-none place-items-center rounded-full border text-sm font-bold ${
                      active ? "border-pen bg-pen text-white" : "border-rose text-rose"
                    }`}
                  >
                    {key}
                  </span>
                  <span>{getOptionText(currentQuestion, key)}</span>
                </button>
              );
            })}
          </div>

          <div className="mt-7 flex items-center justify-between border-t border-rose pt-4">
            <button
              type="button"
              disabled={currentIndex === 0}
              onClick={() => setCurrentIndex((i) => Math.max(0, i - 1))}
              className="cursor-pointer border border-rose bg-white px-4 py-2 text-base font-semibold text-ink hover:border-pen disabled:cursor-not-allowed disabled:opacity-40"
            >
              Previous
            </button>

            {currentIndex < questions.length - 1 ? (
              <button
                type="button"
                onClick={() => setCurrentIndex((i) => Math.min(questions.length - 1, i + 1))}
                className="cursor-pointer bg-pen px-4 py-2 text-base font-semibold text-white hover:opacity-90"
              >
                Next
              </button>
            ) : (
              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitTest()}
                className="cursor-pointer bg-pen px-4 py-2 text-base font-semibold text-white hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {submitting ? "Submitting..." : "Finish & Submit"}
              </button>
            )}
          </div>
        </section>

        <aside className="border border-rose bg-white p-4">
          <h2 className="text-base font-bold text-ink">Questions</h2>
          <div className="mt-3 grid grid-cols-5 gap-2">
            {questions.map((q, idx) => {
              const isCurrent = idx === currentIndex;
              const isAnswered = Boolean(answers[q.id]);

              return (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`cursor-pointer border py-1.5 text-sm font-semibold ${
                    isCurrent
                      ? "border-pen bg-pen text-white"
                      : isAnswered
                        ? "border-pen bg-tint text-pen"
                        : "border-rose bg-white text-ink hover:border-pen"
                  }`}
                >
                  {idx + 1}
                </button>
              );
            })}
          </div>
        </aside>
      </div>
    </div>
  );
}
