"use client";

import { GitBranch } from "lucide-react";

import type { LogicRule, Question } from "@/lib/types";
import { END_TARGET } from "@/lib/types";

/** The answer values a question can branch on (single-select types only). */
function eligibleValues(q: Question): string[] {
  if (q.type === "yes_no") return ["yes", "no"];
  if (q.type === "dropdown") return (q.options.choices ?? []).map((c) => c.label);
  if (q.type === "multiple_choice" && !q.options.allow_multiple)
    return (q.options.choices ?? []).map((c) => c.label);
  return [];
}

/**
 * Basic conditional branching (bonus). For single-select questions, lets the
 * creator send respondents to a later question or the end based on their
 * answer. Rules are stored in options.logic; an empty target means "continue
 * to the next question", so the default behaviour is unchanged.
 */
export function LogicEditor({
  question,
  questions,
  onChange,
}: {
  question: Question;
  questions: Question[];
  onChange: (logic: LogicRule[]) => void;
}) {
  const values = eligibleValues(question);
  if (values.length === 0) return null;

  const currentIndex = questions.findIndex((q) => q.id === question.id);
  const laterQuestions = questions.filter((_, i) => i > currentIndex);
  const rules = question.options.logic ?? [];
  const targetOf = (v: string) => rules.find((r) => r.value === v)?.to ?? "";

  function setTarget(value: string, to: string) {
    const next = rules.filter((r) => r.value !== value);
    if (to) next.push({ value, to });
    onChange(next);
  }

  return (
    <div className="border-t border-neutral-100 pt-4 dark:border-neutral-800">
      <label className="mb-1 flex items-center gap-1.5 text-xs font-medium uppercase tracking-wide text-neutral-500">
        <GitBranch size={13} /> Logic jumps
      </label>
      <p className="mb-2 text-xs text-neutral-400">
        Send people to a later question or the end based on their answer.
      </p>
      <div className="space-y-2">
        {values.map((v) => (
          <div key={v} className="flex items-center gap-2 text-sm">
            <span className="shrink-0 text-neutral-500">If</span>
            <span className="max-w-[72px] shrink-0 truncate rounded bg-neutral-100 px-1.5 py-0.5 text-xs font-medium capitalize dark:bg-neutral-800">
              {v}
            </span>
            <span className="shrink-0 text-neutral-400">&rarr;</span>
            <select
              className="input py-1 text-sm"
              value={targetOf(v)}
              onChange={(e) => setTarget(v, e.target.value)}
            >
              <option value="">Next question</option>
              {laterQuestions.map((t) => (
                <option key={t.id} value={t.id}>
                  {questions.findIndex((q) => q.id === t.id) + 1}.{" "}
                  {t.title ? t.title.slice(0, 24) : "Untitled"}
                </option>
              ))}
              <option value={END_TARGET}>End of form</option>
            </select>
          </div>
        ))}
      </div>
    </div>
  );
}
