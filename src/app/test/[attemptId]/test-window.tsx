"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { Database, Json, Language } from "@/lib/database.types";
import { localized } from "@/lib/utils";
import { submitAttemptAction } from "./actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";

type QuestionRow = Database["public"]["Tables"]["questions"]["Row"];
type AnswerOption = "A" | "B" | "C" | "D";
type AnswerMap = Record<string, AnswerOption>;

export interface QuestionWithUrl extends QuestionRow {
  imageUrl: string | null;
}

function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(clamped / 3600);
  const mins = Math.floor((clamped % 3600) / 60);
  const secs = clamped % 60;
  const mm = String(mins).padStart(2, "0");
  const ss = String(secs).padStart(2, "0");
  return hrs > 0 ? `${hrs}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function TestWindow({
  attemptId,
  testTitleEn,
  testTitleHi,
  questions,
  initialAnswers,
  expiresAtIso,
  serverNowMs,
  initialLang,
}: {
  attemptId: string;
  testTitleEn: string;
  testTitleHi: string;
  questions: QuestionWithUrl[];
  initialAnswers: AnswerMap;
  expiresAtIso: string;
  serverNowMs: number;
  initialLang: Language;
}) {
  const router = useRouter();
  const storageKey = `ss_attempt_${attemptId}`;

  const [lang, setLang] = React.useState<Language>(initialLang);
  const [currentIndex, setCurrentIndex] = React.useState(0);
  const [answers, setAnswers] = React.useState<AnswerMap>(() => {
    if (typeof window === "undefined") return initialAnswers;
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const cached = JSON.parse(raw) as AnswerMap;
        if (cached && typeof cached === "object") {
          return { ...initialAnswers, ...cached };
        }
      }
    } catch {
      // Ignore malformed localStorage
    }
    return initialAnswers;
  });
  const [visited, setVisited] = React.useState<Set<string>>(() => {
    const set = new Set<string>(Object.keys(answers));
    if (questions[0]) set.add(questions[0].id);
    return set;
  });
  const [marked, setMarked] = React.useState<Set<string>>(() => new Set());
  const [syncState, setSyncState] = React.useState<
    "saved" | "saving" | "offline"
  >("saved");
  const [drawerOpen, setDrawerOpen] = React.useState(false);
  const [confirmOpen, setConfirmOpen] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const answersRef = React.useRef<AnswerMap>(answers);
  React.useEffect(() => {
    answersRef.current = answers;
  }, [answers]);

  const autoSubmittedRef = React.useRef(false);
  const mountPerfRef = React.useRef<number | null>(null);
  const expiresAtMs = React.useMemo(
    () => new Date(expiresAtIso).getTime(),
    [expiresAtIso]
  );

  const [secondsLeft, setSecondsLeft] = React.useState<number>(() =>
    Math.max(0, Math.floor((expiresAtMs - serverNowMs) / 1000))
  );

  const saveToServer = React.useCallback(
    async (mapToSave: AnswerMap) => {
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        setSyncState("offline");
        return;
      }

      setSyncState("saving");
      try {
        const supabase = createClient();
        const { data, error } = await supabase.rpc("save_answers", {
          p_attempt_id: attemptId,
          p_answers: mapToSave as unknown as Json,
        });

        if (error) {
          setSyncState("offline");
          return;
        }

        if (data === false) {
          router.replace(`/results/${attemptId}`);
          return;
        }

        setSyncState("saved");
      } catch {
        setSyncState("offline");
      }
    },
    [attemptId, router]
  );

  // Sync any cached localStorage answers on mount & when back online
  React.useEffect(() => {
    try {
      const raw = window.localStorage.getItem(storageKey);
      if (raw) {
        const cached = JSON.parse(raw) as AnswerMap;
        if (
          cached &&
          typeof cached === "object" &&
          Object.keys(cached).length > 0
        ) {
          void saveToServer(answersRef.current);
        }
      }
    } catch {
      // Ignore malformed localStorage
    }

    function handleOnline() {
      void saveToServer(answersRef.current);
    }

    function handleOffline() {
      setSyncState("offline");
    }

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, [storageKey, saveToServer]);

  // Debounced autosave (~1s after a change)
  const saveTimerRef = React.useRef<number | null>(null);
  const scheduleSave = React.useCallback(
    (nextMap: AnswerMap) => {
      try {
        window.localStorage.setItem(storageKey, JSON.stringify(nextMap));
      } catch {
        // Ignore storage quota errors
      }

      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
      }

      saveTimerRef.current = window.setTimeout(() => {
        void saveToServer(nextMap);
      }, 1000);
    },
    [storageKey, saveToServer]
  );

  React.useEffect(() => {
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, []);

  const handleFinalSubmit = React.useCallback(async () => {
    if (submitting) return;
    setSubmitting(true);
    setSubmitError(null);

    const res = await submitAttemptAction({
      attemptId,
      answers: answersRef.current,
    });

    if (!res.ok) {
      setSubmitting(false);
      setSubmitError(res.error ?? "Could not submit test. Please try again.");
      return;
    }

    try {
      window.localStorage.removeItem(storageKey);
    } catch {
      // Ignore
    }

    router.replace(`/results/${attemptId}`);
  }, [attemptId, router, storageKey, submitting]);

  // Monotonic timer immune to device clock changes
  React.useEffect(() => {
    mountPerfRef.current = performance.now();

    const interval = window.setInterval(() => {
      const elapsedMs = performance.now() - (mountPerfRef.current ?? 0);
      const remaining = Math.max(
        0,
        Math.ceil((expiresAtMs - (serverNowMs + elapsedMs)) / 1000)
      );
      setSecondsLeft(remaining);

      if (remaining <= 0 && !autoSubmittedRef.current) {
        autoSubmittedRef.current = true;
        window.clearInterval(interval);
        void handleFinalSubmit();
      }
    }, 500);

    return () => window.clearInterval(interval);
  }, [expiresAtMs, serverNowMs, handleFinalSubmit]);

  const currentQuestion = questions[currentIndex];
  const answeredCount = Object.keys(answers).length;
  const unansweredCount = questions.length - answeredCount;

  function goToQuestion(index: number) {
    const q = questions[index];
    if (!q) return;
    setCurrentIndex(index);
    setVisited((prev) => {
      if (prev.has(q.id)) return prev;
      const next = new Set(prev);
      next.add(q.id);
      return next;
    });
    setDrawerOpen(false);
  }

  function selectOption(option: AnswerOption) {
    if (!currentQuestion) return;
    const next = { ...answers, [currentQuestion.id]: option };
    setAnswers(next);
    answersRef.current = next;
    scheduleSave(next);
  }

  function clearCurrentAnswer() {
    if (!currentQuestion || !(currentQuestion.id in answers)) return;
    const next = { ...answers };
    delete next[currentQuestion.id];
    setAnswers(next);
    answersRef.current = next;
    scheduleSave(next);
  }

  function toggleMarkForReview() {
    if (!currentQuestion) return;
    setMarked((prev) => {
      const next = new Set(prev);
      if (next.has(currentQuestion.id)) {
        next.delete(currentQuestion.id);
      } else {
        next.add(currentQuestion.id);
      }
      return next;
    });
  }

  function getPaletteStatus(qId: string): {
    label: string;
    classes: string;
  } {
    if (marked.has(qId)) {
      return {
        label: "Marked for review",
        classes: "bg-purple-600 text-white border-purple-700",
      };
    }
    if (qId in answers) {
      return {
        label: "Answered",
        classes: "bg-emerald-600 text-white border-emerald-700",
      };
    }
    if (visited.has(qId)) {
      return {
        label: "Not answered",
        classes: "bg-red-500 text-white border-red-600",
      };
    }
    return {
      label: "Not visited",
      classes: "bg-slate-200 text-slate-800 border-slate-300",
    };
  }

  const paletteContent = (
    <div className="space-y-4">
      <div className="grid grid-cols-5 gap-2">
        {questions.map((q, idx) => {
          const status = getPaletteStatus(q.id);
          const isCurrent = idx === currentIndex;
          return (
            <button
              key={q.id}
              type="button"
              onClick={() => goToQuestion(idx)}
              aria-label={`Question ${idx + 1}: ${status.label}`}
              aria-current={isCurrent ? "step" : undefined}
              className={`flex h-10 items-center justify-center rounded-lg border text-sm font-semibold transition cursor-pointer ${
                status.classes
              } ${isCurrent ? "ring-2 ring-indigo-600 ring-offset-2" : ""}`}
            >
              {idx + 1}
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-slate-200 pt-3 text-xs text-slate-600">
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded bg-emerald-600" />
          <span>Answered ({answeredCount})</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded bg-red-500" />
          <span>Not answered</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded bg-purple-600" />
          <span>Marked ({marked.size})</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="h-3.5 w-3.5 rounded bg-slate-200 border border-slate-300" />
          <span>Not visited</span>
        </div>
      </div>
    </div>
  );

  if (!currentQuestion) {
    return null;
  }

  const testTitle = lang === "hi" ? testTitleHi || testTitleEn : testTitleEn;

  return (
    <div className="flex min-h-screen flex-col bg-slate-50">
      {/* Full-screen Test Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white">
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-2 px-3 py-2.5 sm:px-4">
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-sm font-semibold text-slate-900 sm:text-base">
              {testTitle}
            </h1>
            <p className="text-xs text-slate-500">
              {syncState === "saving"
                ? "Saving..."
                : syncState === "offline"
                  ? "Offline — saved locally"
                  : "All answers saved"}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5 text-xs font-medium">
              <button
                type="button"
                onClick={() => setLang("en")}
                className={`rounded-md px-2 py-1 cursor-pointer ${
                  lang === "en"
                    ? "bg-white text-indigo-600 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                EN
              </button>
              <button
                type="button"
                onClick={() => setLang("hi")}
                className={`rounded-md px-2 py-1 cursor-pointer ${
                  lang === "hi"
                    ? "bg-white text-indigo-600 shadow-xs"
                    : "text-slate-600"
                }`}
              >
                हिन्दी
              </button>
            </div>

            <div
              aria-live="off"
              className={`rounded-lg px-2.5 py-1.5 font-mono text-sm font-bold ${
                secondsLeft <= 60
                  ? "bg-red-100 text-red-700"
                  : "bg-slate-100 text-slate-900"
              }`}
            >
              {formatCountdown(secondsLeft)}
            </div>

            <Button
              size="sm"
              variant="outline"
              className="lg:hidden"
              onClick={() => setDrawerOpen(true)}
            >
              Palette
            </Button>

            <Button
              size="sm"
              variant="primary"
              onClick={() => {
                setSubmitError(null);
                setConfirmOpen(true);
              }}
            >
              Submit
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content + Desktop Palette */}
      <div className="mx-auto flex w-full max-w-7xl flex-1 gap-6 px-3 py-4 sm:px-4 sm:py-6">
        <main className="flex min-w-0 flex-1 flex-col justify-between gap-6">
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Badge variant="accent">{currentQuestion.section}</Badge>
                <span className="text-sm font-semibold text-slate-900">
                  Question {currentIndex + 1} of {questions.length}
                </span>
              </div>
              {marked.has(currentQuestion.id) ? (
                <Badge variant="outline" className="border-purple-300 text-purple-700 bg-purple-50">
                  Marked for review
                </Badge>
              ) : null}
            </div>

            <div className="mt-4 space-y-4">
              <p className="whitespace-pre-line text-base font-medium leading-relaxed text-slate-900">
                {localized(currentQuestion, "question", lang)}
              </p>

              {currentQuestion.imageUrl ? (
                <div className="overflow-hidden rounded-lg border border-slate-200 bg-slate-50 p-2">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={currentQuestion.imageUrl}
                    alt={`Question ${currentIndex + 1} figure`}
                    className="max-h-72 w-auto object-contain"
                  />
                </div>
              ) : null}

              <div
                role="radiogroup"
                aria-label={`Options for question ${currentIndex + 1}`}
                className="space-y-3 pt-2"
              >
                {(["A", "B", "C", "D"] as const).map((opt) => {
                  const field = `option_${opt.toLowerCase()}`;
                  const isSelected = answers[currentQuestion.id] === opt;

                  return (
                    <button
                      key={opt}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => selectOption(opt)}
                      className={`flex w-full items-start gap-3 rounded-xl border p-3.5 text-left transition cursor-pointer sm:p-4 ${
                        isSelected
                          ? "border-indigo-600 bg-indigo-50/70 ring-1 ring-indigo-600"
                          : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                      }`}
                    >
                      <span
                        className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold ${
                          isSelected
                            ? "border-indigo-600 bg-indigo-600 text-white"
                            : "border-slate-300 bg-slate-50 text-slate-700"
                        }`}
                      >
                        {opt}
                      </span>
                      <span className="whitespace-pre-line pt-0.5 text-sm text-slate-900 sm:text-base">
                        {localized(currentQuestion, field, lang)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Action Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 shadow-xs">
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                size="sm"
                disabled={currentIndex === 0}
                onClick={() => goToQuestion(currentIndex - 1)}
              >
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!(currentQuestion.id in answers)}
                onClick={clearCurrentAnswer}
              >
                Clear
              </Button>
              <Button
                variant="secondary"
                size="sm"
                onClick={toggleMarkForReview}
              >
                {marked.has(currentQuestion.id)
                  ? "Unmark review"
                  : "Mark for review"}
              </Button>
            </div>

            <Button
              size="sm"
              onClick={() => {
                if (currentIndex < questions.length - 1) {
                  goToQuestion(currentIndex + 1);
                } else {
                  setConfirmOpen(true);
                }
              }}
            >
              {currentIndex < questions.length - 1
                ? "Save & Next"
                : "Review & Submit"}
            </Button>
          </div>
        </main>

        {/* Desktop Palette */}
        <aside className="hidden w-72 shrink-0 lg:block">
          <div className="sticky top-20 rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <h2 className="mb-3 text-sm font-semibold text-slate-900">
              Question Palette
            </h2>
            {paletteContent}
          </div>
        </aside>
      </div>

      {/* Mobile Palette Drawer */}
      {drawerOpen ? (
        <div
          className="fixed inset-0 z-50 flex justify-end lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Question palette"
        >
          <div
            className="fixed inset-0 bg-slate-900/50"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 flex h-full w-80 max-w-full flex-col bg-white p-4 shadow-xl">
            <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3">
              <h2 className="text-base font-semibold text-slate-900">
                Question Palette
              </h2>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close palette"
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                ×
              </button>
            </div>
            <div className="overflow-y-auto">{paletteContent}</div>
          </div>
        </div>
      ) : null}

      {/* Submit Confirmation Dialog */}
      <Dialog
        open={confirmOpen}
        onClose={() => {
          if (!submitting) setConfirmOpen(false);
        }}
        title="Submit test?"
        description="Once submitted, you cannot change your answers."
      >
        <div className="space-y-4">
          {submitError ? (
            <div
              role="alert"
              className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700"
            >
              {submitError}
            </div>
          ) : null}

          <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-sm">
            <div>
              <span className="text-slate-500">Answered</span>
              <p className="text-lg font-bold text-emerald-700">
                {answeredCount}
              </p>
            </div>
            <div>
              <span className="text-slate-500">Unanswered</span>
              <p className="text-lg font-bold text-slate-900">
                {unansweredCount}
              </p>
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              disabled={submitting}
              onClick={() => setConfirmOpen(false)}
            >
              Back to test
            </Button>
            <Button
              loading={submitting}
              onClick={() => void handleFinalSubmit()}
            >
              Confirm submit
            </Button>
          </div>
        </div>
      </Dialog>
    </div>
  );
}
