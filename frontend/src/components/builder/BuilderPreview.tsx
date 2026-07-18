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
      <div className="flex h-full items-center justify-center text-sm text-neutral-400">
        Your form preview will appear here.
      </div>
    );
  }

  return (
    <div className="flex h-full items-center justify-center p-8">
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
          <span className="btn-accent pointer-events-none">OK ✓</span>
        </div>
      </div>
    </div>
  );
}
