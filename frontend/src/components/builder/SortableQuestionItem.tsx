"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, Trash2 } from "lucide-react";

import { QUESTION_TYPE_MAP } from "@/lib/questionTypes";
import type { Question } from "@/lib/types";
import { cn } from "@/lib/utils";

interface Props {
  question: Question;
  index: number;
  selected: boolean;
  onSelect: () => void;
  onDelete: () => void;
}

/** A draggable row in the builder's question list. */
export function SortableQuestionItem({
  question,
  index,
  selected,
  onSelect,
  onDelete,
}: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id: question.id });
  const meta = QUESTION_TYPE_MAP[question.type];
  const Icon = meta.icon;

  return (
    <div
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={cn(
        "group flex items-center gap-2 rounded-lg border px-2 py-2 text-sm transition-colors",
        selected
          ? "border-accent bg-accent/5"
          : "border-transparent hover:bg-neutral-100 dark:hover:bg-neutral-800",
        isDragging && "z-10 opacity-80 shadow-lg",
      )}
    >
      <button
        {...attributes}
        {...listeners}
        className="cursor-grab touch-none text-neutral-300 hover:text-neutral-500 active:cursor-grabbing"
        aria-label="Drag to reorder"
      >
        <GripVertical size={16} />
      </button>

      <button onClick={onSelect} className="flex min-w-0 flex-1 items-center gap-2 text-left">
        <span className="text-[11px] font-semibold text-neutral-400">{index + 1}</span>
        <span
          className={cn(
            "flex h-6 w-6 shrink-0 items-center justify-center rounded",
            meta.color,
          )}
        >
          <Icon size={13} />
        </span>
        <span className="truncate">
          {question.title || <span className="text-neutral-400">Untitled question</span>}
        </span>
        {question.required && <span className="text-red-500">*</span>}
      </button>

      <button
        onClick={onDelete}
        className="text-neutral-300 opacity-0 transition-opacity hover:text-red-500 group-hover:opacity-100"
        aria-label="Delete question"
      >
        <Trash2 size={15} />
      </button>
    </div>
  );
}
