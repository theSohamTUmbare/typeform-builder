"use client";

import { motion } from "framer-motion";
import { ArrowDown, ArrowUp, Check, Loader2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { api, ApiError } from "@/lib/api";
import { END_TARGET, type Form } from "@/lib/types";
import { validateAnswer } from "@/lib/validateAnswer";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { QuestionInput } from "./QuestionInput";

type Phase = "welcome" | "questions" | "thankyou";

const AUTO_ADVANCE_TYPES = new Set(["yes_no", "dropdown"]);

export function FormRunner({ formId }: { formId: string }) {
  const [form, setForm] = useState<Form | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [phase, setPhase] = useState<Phase>("welcome");
  const [index, setIndex] = useState(0);
  const [history, setHistory] = useState<number[]>([]); // visited indices, for Back
  const [direction, setDirection] = useState(1);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const responseIdRef = useRef<string | undefined>(undefined);

  useEffect(() => {
    api
      .getPublicForm(formId)
      .then(setForm)
      .catch(() => setNotFound(true));
  }, [formId]);

  const questions = form?.questions ?? [];
  const current = questions[index];

  const begin = useCallback(async () => {
    setIndex(0);
    setHistory([]);
    setPhase("questions");
    // Register an in-progress response for completion-rate tracking. Best-effort.
    try {
      const r = await api.startResponse(formId);
      responseIdRef.current = r.id;
    } catch {
      /* non-fatal: submission will create a response if needed */
    }
  }, [formId]);

  const submit = useCallback(
    async (finalAnswers: Record<string, unknown>) => {
      setSubmitting(true);
      const payload = Object.entries(finalAnswers)
        .filter(([, v]) => v !== null && v !== undefined && v !== "")
        .map(([question_id, value]) => ({ question_id, value }));
      try {
        await api.submitResponse(formId, payload, responseIdRef.current);
        setPhase("thankyou");
      } catch (e) {
        if (e instanceof ApiError && e.status === 422) {
          setError("Some answers are invalid. Please review your responses.");
        } else {
          setError("Something went wrong submitting your response.");
        }
        setSubmitting(false);
      }
    },
    [formId],
  );

  // Resolve the next step from a question given its answer. Honours basic
  // branching rules stored in options.logic; otherwise goes to the next
  // question in order. Returns a target index or "end".
  const resolveNext = useCallback(
    (q: (typeof questions)[number], idx: number, value: unknown): number | "end" => {
      const rules = q.options?.logic;
      if (Array.isArray(rules) && rules.length > 0) {
        const answerVal = Array.isArray(value) ? value[0] : value;
        const match = rules.find((r) => r.value === String(answerVal));
        if (match) {
          if (match.to === END_TARGET) return "end";
          const targetIdx = questions.findIndex((x) => x.id === match.to);
          if (targetIdx >= 0) return targetIdx;
        }
      }
      return idx + 1 <= questions.length - 1 ? idx + 1 : "end";
    },
    [questions],
  );

  // Shared advance used by the OK button, Enter/↓, and choice auto-advance.
  const advance = useCallback(
    (answersObj: Record<string, unknown>) => {
      if (!current) return;
      const err = validateAnswer(current, answersObj[current.id]);
      if (err) {
        setError(err);
        return;
      }
      setError(null);
      const next = resolveNext(current, index, answersObj[current.id]);
      if (next === "end") {
        submit(answersObj);
      } else {
        setHistory((h) => [...h, index]); // remember where we came from
        setDirection(1);
        setIndex(next);
      }
    },
    [current, index, resolveNext, submit],
  );

  const goNext = useCallback(() => advance(answers), [advance, answers]);

  const goPrev = useCallback(() => {
    if (history.length === 0) return;
    const prev = history[history.length - 1];
    setHistory(history.slice(0, -1));
    setError(null);
    setDirection(-1);
    setIndex(prev);
  }, [history]);

  // Keyboard navigation: Enter / ↓ to advance, ↑ to go back. When a form field
  // is focused, we let the field handle its own keys — single-line inputs
  // advance via their own Enter handler, and textareas keep Enter/arrows for
  // editing. This avoids a double-advance (the bug where Enter skipped a
  // question).
  useEffect(() => {
    if (phase !== "questions") return;
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      const inField = tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT";
      if (inField) return;
      if (e.key === "Enter" || e.key === "ArrowDown") {
        e.preventDefault();
        goNext();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        goPrev();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [phase, goNext, goPrev]);

  function setAnswer(value: unknown) {
    if (!current) return;
    setAnswers((a) => ({ ...a, [current.id]: value }));
    setError(null);
    // Typeform-style auto-advance for single-select controls (routes through
    // `advance`, so branching rules apply here too).
    if (AUTO_ADVANCE_TYPES.has(current.type) && value) {
      setTimeout(() => advance({ ...answers, [current.id]: value }), 350);
    }
  }

  if (notFound) {
    return (
      <Centered>
        <h1 className="text-2xl font-bold">Form not available</h1>
        <p className="mt-2 text-neutral-500">
          This form doesn&apos;t exist or hasn&apos;t been published yet.
        </p>
      </Centered>
    );
  }

  if (!form) {
    return (
      <Centered>
        <Loader2 className="animate-spin text-neutral-400" />
      </Centered>
    );
  }

  const thankYou = form.settings?.thank_you ?? {};

  return (
    <div className="relative flex h-screen flex-col overflow-hidden bg-white dark:bg-neutral-950">
      <div className="absolute right-4 top-4 z-20">
        <ThemeToggle />
      </div>

      {/* Progress bar */}
      {phase === "questions" && (
        <div className="absolute left-0 top-0 z-10 h-1.5 w-full bg-neutral-100 dark:bg-neutral-800">
          <motion.div
            className="h-full bg-accent"
            initial={false}
            animate={{ width: `${((index + 1) / questions.length) * 100}%` }}
            transition={{ duration: 0.3 }}
          />
        </div>
      )}

      {/*
        The current "screen" is a motion.section keyed so React remounts it on
        every screen change, replaying the enter animation. We deliberately do
        NOT use AnimatePresence exit animations here: correctness must never
        depend on an exit animation completing (a throttled/backgrounded tab can
        stall rAF and never fire completion). The incoming screen animates in;
        the outgoing one unmounts immediately.
      */}
      <motion.section
        key={phase === "questions" ? `q-${current?.id ?? index}` : phase}
        className="flex flex-1 items-center justify-center px-6"
        initial={{ opacity: 0, y: direction < 0 ? -50 : 50 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
      >
        <>
          {phase === "welcome" && (
            <div className="max-w-xl text-center">
              <h1 className="text-3xl font-bold sm:text-4xl">{form.title}</h1>
              {form.description && (
                <p className="mt-4 text-lg text-neutral-500 dark:text-neutral-400">
                  {form.description}
                </p>
              )}
              <button
                className="btn-primary mt-8 px-6 py-3 text-base"
                onClick={begin}
                disabled={questions.length === 0}
              >
                Start <span className="ml-1 opacity-70">press Enter ↵</span>
              </button>
              {questions.length === 0 && (
                <p className="mt-4 text-sm text-neutral-400">
                  This form has no questions yet.
                </p>
              )}
            </div>
          )}

          {phase === "questions" && current && (
            <div className="w-full max-w-2xl">
              <div className="mb-3 flex items-center gap-2 text-sm font-medium text-accent">
                <span>{index + 1}</span>
                <ArrowRightIcon />
              </div>
              <h2 className="respondent-question mb-2">
                {current.title || "Untitled question"}
                {current.required && <span className="ml-1 text-red-500">*</span>}
              </h2>
              {current.description && (
                <p className="mb-6 text-neutral-500 dark:text-neutral-400">
                  {current.description}
                </p>
              )}

              <div className="mt-6">
                <QuestionInput
                  key={current.id}
                  question={current}
                  value={answers[current.id]}
                  onChange={setAnswer}
                  onEnter={goNext}
                  autoFocus
                />
              </div>

              {error && <p className="mt-3 text-sm text-red-500">{error}</p>}

              <div className="mt-8 flex items-center gap-3">
                <button
                  className="btn-primary px-6 py-2.5 text-base"
                  onClick={goNext}
                  disabled={submitting}
                >
                  {submitting ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : index === questions.length - 1 ? (
                    "Submit"
                  ) : (
                    "OK"
                  )}
                  {!submitting && <Check size={16} />}
                </button>
                <span className="text-sm text-neutral-400">press Enter ↵</span>
              </div>
            </div>
          )}

          {phase === "thankyou" && (
            <div className="max-w-xl text-center">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ delay: 0.1, type: "spring" }}
                className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-green-100 text-green-600 dark:bg-green-900/40"
              >
                <Check size={32} />
              </motion.div>
              <h1 className="text-3xl font-bold">{thankYou.title || "Thank you!"}</h1>
              <p className="mt-3 text-lg text-neutral-500 dark:text-neutral-400">
                {thankYou.message || "Your response has been recorded."}
              </p>
            </div>
          )}
        </>
      </motion.section>

      {/* Nav arrows (bottom-right), Typeform-style */}
      {phase === "questions" && (
        <div className="absolute bottom-6 right-6 z-10 flex overflow-hidden rounded-lg border border-neutral-200 shadow-sm dark:border-neutral-700">
          <button
            onClick={goPrev}
            disabled={history.length === 0}
            className="bg-neutral-900 p-2.5 text-white transition-colors hover:bg-neutral-700 disabled:opacity-40 dark:bg-neutral-100 dark:text-neutral-900"
            aria-label="Previous question"
          >
            <ArrowUp size={18} />
          </button>
          <button
            onClick={goNext}
            className="border-l border-white/20 bg-neutral-900 p-2.5 text-white transition-colors hover:bg-neutral-700 dark:bg-neutral-100 dark:text-neutral-900"
            aria-label="Next question"
          >
            <ArrowDown size={18} />
          </button>
        </div>
      )}
    </div>
  );
}

function Centered({ children }: { children: React.ReactNode }) {
  return (
    <div className="flex h-screen flex-col items-center justify-center px-6 text-center">
      {children}
    </div>
  );
}

function ArrowRightIcon() {
  return <span className="text-neutral-300">→</span>;
}
