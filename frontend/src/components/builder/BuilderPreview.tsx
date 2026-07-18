"use client";

import { useState } from "react";

import type { Question } from "@/lib/types";
import { QuestionInput } from "@/components/respondent/QuestionInput";

/**
 * Live preview of the selected question exactly as a respondent will see it.
 * Interactive locally (state is throwaway) so the creator can feel the control,
 * but nothing is submitted.
 */
export function BuilderPreview({
  question,
  index,
}: {
  question: Question | null;
  index: number;
}) {
  const [value, setValue] = useState<unknown>(null);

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
          </div>
          <h2 className="respondent-question mb-2">
            {question.title || "Your question here"}
            {question.required && <span className="ml-1 text-red-500">*</span>}
          </h2>
          {question.description && (
            <p className="mb-6 text-neutral-500 dark:text-neutral-400">
              {question.description}
            </p>
          )}
          <div className="mt-6">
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
