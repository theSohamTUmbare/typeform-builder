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
}

export const QUESTION_TYPES: QuestionTypeMeta[] = [
  {
    type: "short_text",
    label: "Short text",
    icon: Type,
    description: "A single line of text",
    defaultOptions: () => ({}),
  },
  {
    type: "long_text",
    label: "Long text",
    icon: AlignLeft,
    description: "A multi-line paragraph",
    defaultOptions: () => ({}),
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
  },
  {
    type: "email",
    label: "Email",
    icon: Mail,
    description: "A validated email address",
    defaultOptions: () => ({}),
  },
  {
    type: "number",
    label: "Number",
    icon: Hash,
    description: "A numeric value",
    defaultOptions: () => ({}),
  },
  {
    type: "yes_no",
    label: "Yes / No",
    icon: ToggleLeft,
    description: "A simple yes or no",
    defaultOptions: () => ({}),
  },
  {
    type: "rating",
    label: "Rating",
    icon: Star,
    description: "A star rating scale",
    defaultOptions: () => ({ max: 5 }),
    hasChoices: false,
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
