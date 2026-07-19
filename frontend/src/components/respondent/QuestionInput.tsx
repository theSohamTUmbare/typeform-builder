"use client";

import { Star } from "lucide-react";

import type { Question } from "@/lib/types";
import { cn } from "@/lib/utils";

interface QuestionInputProps {
  question: Question;
  value: unknown;
  onChange: (value: unknown) => void;
  onEnter?: () => void;
  autoFocus?: boolean;
  /** When true, inputs are non-interactive (builder live preview). */
  preview?: boolean;
}

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/**
 * Renders the correct input control for a question type. Shared by the builder's
 * live preview and the public respondent runner so the two never drift apart.
 */
export function QuestionInput({
  question,
  value,
  onChange,
  onEnter,
  autoFocus,
  preview = false,
}: QuestionInputProps) {
  const disabled = preview;

  // Enter advances from single-line inputs. (Multi-line text uses Enter for a
  // newline and advances via the OK button.) The parent's global key handler
  // deliberately ignores keys while a field is focused, so this is the *only*
  // place Enter is handled for these inputs — no double-advance.
  const handleKey = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && onEnter) {
      e.preventDefault();
      onEnter();
    }
  };

  switch (question.type) {
    case "short_text":
    case "email":
    case "number":
      return (
        <input
          type={question.type === "number" ? "number" : question.type === "email" ? "email" : "text"}
          className="w-full border-b-2 border-neutral-300 bg-transparent pb-2 text-xl outline-none transition-colors placeholder:text-neutral-400 focus:border-accent dark:border-neutral-600"
          placeholder={
            question.type === "email"
              ? "name@example.com"
              : question.type === "number"
                ? "Type a number…"
                : "Type your answer here…"
          }
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKey}
          autoFocus={autoFocus}
          disabled={disabled}
        />
      );

    case "long_text":
      return (
        <textarea
          rows={3}
          className="w-full resize-none border-b-2 border-neutral-300 bg-transparent pb-2 text-xl outline-none transition-colors placeholder:text-neutral-400 focus:border-accent dark:border-neutral-600"
          placeholder="Type your answer here…"
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          autoFocus={autoFocus}
          disabled={disabled}
        />
      );

    case "yes_no":
      return (
        <div className="flex flex-col gap-3 sm:flex-row">
          {["yes", "no"].map((opt) => (
            <button
              key={opt}
              type="button"
              disabled={disabled}
              onClick={() => onChange(opt)}
              className={cn(
                "flex items-center gap-3 rounded-lg border-2 px-5 py-3 text-left text-lg capitalize transition-all",
                value === opt
                  ? "border-accent bg-accent/10"
                  : "border-neutral-300 hover:border-neutral-500 dark:border-neutral-600",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-7 items-center justify-center rounded-md border text-sm font-semibold",
                  value === opt
                    ? "border-accent text-accent"
                    : "border-neutral-300 bg-white text-neutral-500 dark:border-neutral-500 dark:bg-neutral-900 dark:text-neutral-300",
                )}
              >
                {opt === "yes" ? "Y" : "N"}
              </span>
              {opt}
            </button>
          ))}
        </div>
      );

    case "multiple_choice": {
      const choices = question.options.choices ?? [];
      const allowMultiple = question.options.allow_multiple ?? false;
      const selected: string[] = Array.isArray(value)
        ? (value as string[])
        : value
          ? [value as string]
          : [];

      const toggle = (label: string) => {
        if (allowMultiple) {
          onChange(
            selected.includes(label)
              ? selected.filter((s) => s !== label)
              : [...selected, label],
          );
        } else {
          onChange(label);
        }
      };

      return (
        <div className="flex flex-col gap-3">
          {choices.map((c, i) => {
            const active = selected.includes(c.label);
            return (
              <button
                key={i}
                type="button"
                disabled={disabled}
                onClick={() => toggle(c.label)}
                className={cn(
                  "flex items-center gap-3 rounded-lg border-2 px-4 py-3 text-left text-lg transition-all",
                  active
                    ? "border-accent bg-accent/10"
                    : "border-neutral-300 hover:border-neutral-500 dark:border-neutral-600",
                )}
              >
                <span
                  className={cn(
                    "flex h-7 w-7 items-center justify-center rounded-md border text-sm font-semibold",
                    active
                      ? "border-accent text-accent"
                      : "border-neutral-300 bg-white text-neutral-500 dark:border-neutral-500 dark:bg-neutral-900 dark:text-neutral-300",
                  )}
                >
                  {LETTERS[i] ?? i + 1}
                </span>
                {c.label}
              </button>
            );
          })}
          {choices.length === 0 && (
            <p className="text-sm text-neutral-400">No options added yet.</p>
          )}
        </div>
      );
    }

    case "dropdown": {
      const choices = question.options.choices ?? [];
      return (
        <select
          className="w-full border-b-2 border-neutral-300 bg-transparent pb-2 text-xl outline-none focus:border-accent dark:border-neutral-600 dark:bg-neutral-900"
          value={(value as string) ?? ""}
          onChange={(e) => onChange(e.target.value)}
          disabled={disabled}
        >
          <option value="">Select an option…</option>
          {choices.map((c, i) => (
            <option key={i} value={c.label}>
              {c.label}
            </option>
          ))}
        </select>
      );
    }

    case "rating": {
      const max = question.options.max ?? 5;
      const current = Number(value) || 0;
      return (
        <div className="flex gap-2">
          {Array.from({ length: max }).map((_, i) => {
            const n = i + 1;
            return (
              <button
                key={n}
                type="button"
                disabled={disabled}
                onClick={() => onChange(n)}
                className="transition-transform hover:scale-110"
                aria-label={`Rate ${n}`}
              >
                <Star
                  size={40}
                  className={cn(
                    n <= current
                      ? "fill-yellow-400 text-yellow-400"
                      : "text-neutral-300 dark:text-neutral-600",
                  )}
                />
              </button>
            );
          })}
        </div>
      );
    }

    default:
      return null;
  }
}
