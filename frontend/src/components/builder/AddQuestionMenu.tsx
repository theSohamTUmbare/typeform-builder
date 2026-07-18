"use client";

import { Plus } from "lucide-react";

import { QUESTION_TYPES } from "@/lib/questionTypes";
import type { QuestionType } from "@/lib/types";
import { DropdownMenu } from "@/components/ui/DropdownMenu";

/** "+ Add question" button that opens the eight question-type choices. */
export function AddQuestionMenu({
  onAdd,
  full = false,
}: {
  onAdd: (type: QuestionType) => void;
  full?: boolean;
}) {
  return (
    <DropdownMenu
      align="left"
      direction="up"
      trigger={
        <span className={full ? "btn-outline w-full" : "btn-primary"}>
          <Plus size={16} /> Add question
        </span>
      }
    >
      {(close) => (
        <div className="max-h-80 w-56 overflow-y-auto">
          {QUESTION_TYPES.map((meta) => {
            const Icon = meta.icon;
            return (
              <button
                key={meta.type}
                onClick={() => {
                  close();
                  onAdd(meta.type);
                }}
                className="flex w-full items-center gap-3 px-3 py-2 text-left text-sm hover:bg-neutral-100 dark:hover:bg-neutral-800"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-md bg-neutral-100 text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
                  <Icon size={16} />
                </span>
                <span>
                  <span className="block font-medium">{meta.label}</span>
                  <span className="block text-xs text-neutral-400">
                    {meta.description}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      )}
    </DropdownMenu>
  );
}
