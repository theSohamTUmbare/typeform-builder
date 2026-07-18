// Metadata describing each of the eight question types: label, icon, and the
// default `options` payload a freshly-added question of that type should carry.
import {
  AlignLeft,
  CheckSquare,
  ChevronDownSquare,
  Hash,
  Mail,
  Star,
  ToggleLeft,
  Type,
  type LucideIcon,
} from "lucide-react";

import type { QuestionType, QuestionOptions } from "./types";

export interface QuestionTypeMeta {
  type: QuestionType;
  label: string;
  icon: LucideIcon;
  description: string;
  defaultOptions: () => QuestionOptions;
  /** True when this type stores a list of selectable choices. */
  hasChoices?: boolean;
  /** Tailwind classes for the colored type badge (like Typeform's list icons). */
  color: string;
}

export const QUESTION_TYPES: QuestionTypeMeta[] = [
  {
    type: "short_text",
    label: "Short text",
    icon: Type,
    description: "A single line of text",
    defaultOptions: () => ({}),
    color: "bg-sky-100 text-sky-600 dark:bg-sky-500/20 dark:text-sky-300",
  },
  {
    type: "long_text",
    label: "Long text",
    icon: AlignLeft,
    description: "A multi-line paragraph",
    defaultOptions: () => ({}),
    color: "bg-blue-100 text-blue-600 dark:bg-blue-500/20 dark:text-blue-300",
  },
  {
    type: "multiple_choice",
    label: "Multiple choice",
    icon: CheckSquare,
    description: "Pick one or many options",
    defaultOptions: () => ({
      allow_multiple: false,
      choices: [{ label: "Option 1" }, { label: "Option 2" }],
    }),
    hasChoices: true,
    color: "bg-violet-100 text-violet-600 dark:bg-violet-500/20 dark:text-violet-300",
  },
  {
    type: "dropdown",
    label: "Dropdown",
    icon: ChevronDownSquare,
    description: "Choose from a dropdown list",
    defaultOptions: () => ({
      choices: [{ label: "Option 1" }, { label: "Option 2" }],
    }),
    hasChoices: true,
    color: "bg-fuchsia-100 text-fuchsia-600 dark:bg-fuchsia-500/20 dark:text-fuchsia-300",
  },
  {
    type: "email",
    label: "Email",
    icon: Mail,
    description: "A validated email address",
    defaultOptions: () => ({}),
    color: "bg-rose-100 text-rose-600 dark:bg-rose-500/20 dark:text-rose-300",
  },
  {
    type: "number",
    label: "Number",
    icon: Hash,
    description: "A numeric value",
    defaultOptions: () => ({}),
    color: "bg-amber-100 text-amber-600 dark:bg-amber-500/20 dark:text-amber-300",
  },
  {
    type: "yes_no",
    label: "Yes / No",
    icon: ToggleLeft,
    description: "A simple yes or no",
    defaultOptions: () => ({}),
    color: "bg-emerald-100 text-emerald-600 dark:bg-emerald-500/20 dark:text-emerald-300",
  },
  {
    type: "rating",
    label: "Rating",
    icon: Star,
    description: "A star rating scale",
    defaultOptions: () => ({ max: 5 }),
    hasChoices: false,
    color: "bg-yellow-100 text-yellow-600 dark:bg-yellow-500/20 dark:text-yellow-300",
  },
];

export const QUESTION_TYPE_MAP: Record<QuestionType, QuestionTypeMeta> =
  QUESTION_TYPES.reduce(
    (acc, meta) => {
      acc[meta.type] = meta;
      return acc;
    },
    {} as Record<QuestionType, QuestionTypeMeta>,
  );
