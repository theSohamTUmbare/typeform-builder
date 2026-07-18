"use client";

import { GripVertical, Plus, X } from "lucide-react";

import type { Choice } from "@/lib/types";

/** Editor for the choice list of multiple-choice and dropdown questions. */
export function ChoicesEditor({
  choices,
  onChange,
}: {
  choices: Choice[];
  onChange: (choices: Choice[]) => void;
}) {
  const update = (i: number, label: string) => {
    const next = choices.slice();
    next[i] = { label };
    onChange(next);
  };
  const remove = (i: number) => onChange(choices.filter((_, idx) => idx !== i));
  const add = () => onChange([...choices, { label: `Option ${choices.length + 1}` }]);

  return (
    <div className="space-y-2">
      <label className="block text-xs font-medium uppercase tracking-wide text-neutral-500">
        Options
      </label>
      {choices.map((c, i) => (
        <div key={i} className="flex items-center gap-1">
          <GripVertical size={14} className="text-neutral-300" />
          <input
            className="input py-1.5"
            value={c.label}
            placeholder={`Option ${i + 1}`}
            onChange={(e) => update(i, e.target.value)}
          />
          <button
            onClick={() => remove(i)}
            className="text-neutral-400 hover:text-red-500 disabled:opacity-30"
            disabled={choices.length <= 1}
            aria-label="Remove option"
          >
            <X size={16} />
          </button>
        </div>
      ))}
      <button onClick={add} className="btn-ghost !px-2 text-sm text-accent">
        <Plus size={15} /> Add option
      </button>
    </div>
  );
}
