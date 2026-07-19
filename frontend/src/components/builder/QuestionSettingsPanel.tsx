"use client";

import { QUESTION_TYPE_MAP } from "@/lib/questionTypes";
import type { Choice, LogicRule, Question, QuestionType } from "@/lib/types";
import { ChoicesEditor } from "./ChoicesEditor";
import { LogicEditor } from "./LogicEditor";

interface Props {
  question: Question | null;
  questions: Question[];
  onPatch: (patch: Partial<Question>) => void;
}

/** Right-hand panel that edits the currently selected question's settings. */
export function QuestionSettingsPanel({ question, questions, onPatch }: Props) {
  if (!question) {
    return (
      <div className="flex h-full items-center justify-center p-6 text-center text-sm text-neutral-400">
        Select a question to edit its settings, or add a new one.
      </div>
    );
  }

  const meta = QUESTION_TYPE_MAP[question.type];
  const setOptions = (patch: Record<string, unknown>) =>
    onPatch({ options: { ...question.options, ...patch } });

  return (
    <div className="space-y-5 p-5">
      <div>
        <span className={`inline-flex items-center gap-2 rounded-md px-2 py-1 text-xs font-medium ${meta.color}`}>
          <meta.icon size={13} /> {meta.label}
        </span>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500">
          Question
        </label>
        <textarea
          rows={2}
          className="input resize-none"
          placeholder="Your question"
          value={question.title}
          onChange={(e) => onPatch({ title: e.target.value })}
        />
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500">
          Description / help text
        </label>
        <input
          className="input"
          placeholder="Optional supporting text"
          value={question.description ?? ""}
          onChange={(e) => onPatch({ description: e.target.value })}
        />
      </div>

      {/* Change type */}
      <div>
        <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500">
          Type
        </label>
        <select
          className="input"
          value={question.type}
          onChange={(e) => {
            const newType = e.target.value as QuestionType;
            const defaults = QUESTION_TYPE_MAP[newType].defaultOptions();
            onPatch({ type: newType, options: defaults });
          }}
        >
          {Object.values(QUESTION_TYPE_MAP).map((m) => (
            <option key={m.type} value={m.type}>
              {m.label}
            </option>
          ))}
        </select>
      </div>

      {/* Choices for MC / dropdown */}
      {meta.hasChoices && (
        <ChoicesEditor
          choices={question.options.choices ?? []}
          onChange={(choices: Choice[]) => setOptions({ choices })}
        />
      )}

      {/* Multiple selection toggle (MC only) */}
      {question.type === "multiple_choice" && (
        <ToggleRow
          label="Allow multiple selections"
          checked={!!question.options.allow_multiple}
          onChange={(v) => setOptions({ allow_multiple: v })}
        />
      )}

      {/* Rating scale */}
      {question.type === "rating" && (
        <div>
          <label className="mb-1 block text-xs font-medium uppercase tracking-wide text-neutral-500">
            Number of stars
          </label>
          <select
            className="input"
            value={question.options.max ?? 5}
            onChange={(e) => setOptions({ max: Number(e.target.value) })}
          >
            {[3, 4, 5, 7, 10].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </div>
      )}

      <div className="border-t border-neutral-100 pt-4 dark:border-neutral-800">
        <ToggleRow
          label="Required"
          checked={question.required}
          onChange={(v) => onPatch({ required: v })}
        />
      </div>

      <LogicEditor
        question={question}
        questions={questions}
        onChange={(logic: LogicRule[]) => setOptions({ logic })}
      />
    </div>
  );
}

function ToggleRow({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <label className="flex cursor-pointer items-center justify-between">
      <span className="text-sm font-medium">{label}</span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative h-6 w-11 rounded-full transition-colors ${
          checked ? "bg-accent" : "bg-neutral-300 dark:bg-neutral-600"
        }`}
      >
        <span
          className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition-transform ${
            checked ? "left-0.5 translate-x-5" : "left-0.5"
          }`}
        />
      </button>
    </label>
  );
}
