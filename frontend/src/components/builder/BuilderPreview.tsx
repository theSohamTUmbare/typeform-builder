"use client";

import { useEffect, useRef, useState } from "react";

import type { Question } from "@/lib/types";
import { QuestionInput } from "@/components/respondent/QuestionInput";

/**
 * The builder canvas: shows the selected question as a respondent will see it,
 * AND lets the creator edit the title/description inline, directly on the card
 * (Typeform-style). Edits flow through `onPatch` into the same debounced
 * autosave used by the settings panel, so the two stay in sync. The answer
 * control below is an interactive preview only — nothing is submitted.
 */
export function BuilderPreview({
  question,
  index,
  onPatch,
}: {
  question: Question | null;
  index: number;
  onPatch: (patch: Partial<Question>) => void;
}) {
  const [value, setValue] = useState<unknown>(null);
  const titleRef = useRef<HTMLTextAreaElement>(null);

  // Auto-grow the title textarea to fit its content.
  useEffect(() => {
    const el = titleRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${el.scrollHeight}px`;
    }
  }, [question?.title, question?.id]);

  if (!question) {
    return (
      <div className="flex h-full items-center justify-center p-8">
        <div className="flex h-full max-h-[80vh] w-full max-w-3xl items-center justify-center rounded-2xl border border-dashed border-neutral-300 bg-white text-sm text-neutral-400 dark:border-neutral-700 dark:bg-neutral-950">
          Your form preview will appear here.
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-full items-center justify-center p-6 lg:p-10">
      {/* White card on the grey canvas, like Typeform's builder preview. */}
      <div className="flex h-full max-h-[80vh] w-full max-w-3xl items-center rounded-2xl border border-neutral-200 bg-white px-10 py-12 shadow-sm dark:border-neutral-800 dark:bg-neutral-950">
        <div className="w-full max-w-xl">
          <div className="mb-3 flex items-center gap-2 text-sm font-medium text-accent">
            <span>{index + 1}</span>
            <span className="text-neutral-300">→</span>
            {question.required && (
              <span className="rounded bg-red-50 px-1.5 py-0.5 text-[11px] font-medium text-red-500 dark:bg-red-500/10">
                Required
              </span>
            )}
          </div>

          {/* Inline-editable title */}
          <textarea
            ref={titleRef}
            rows={1}
            value={question.title}
            onChange={(e) => onPatch({ title: e.target.value })}
            placeholder="Your question here"
            aria-label="Question title"
            className="respondent-question mb-2 w-full resize-none overflow-hidden border-0 bg-transparent p-0 outline-none placeholder:text-neutral-300 dark:placeholder:text-neutral-600"
          />

          {/* Inline-editable description */}
          <input
            value={question.description ?? ""}
            onChange={(e) => onPatch({ description: e.target.value })}
            placeholder="Description (optional)"
            aria-label="Question description"
            className="mb-6 w-full border-0 bg-transparent p-0 text-lg text-neutral-500 outline-none placeholder:text-neutral-300 dark:text-neutral-400 dark:placeholder:text-neutral-600"
          />

          <div className="mt-2">
            {/* key forces fresh local state when switching questions */}
            <QuestionInput
              key={question.id}
              question={question}
              value={value}
              onChange={setValue}
            />
          </div>
          <div className="mt-8">
            <span className="btn-primary pointer-events-none">OK ✓</span>
          </div>
        </div>
      </div>
    </div>
  );
}
