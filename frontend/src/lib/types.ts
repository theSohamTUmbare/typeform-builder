// Shared TypeScript types mirroring the backend API contract.

export type QuestionType =
  | "short_text"
  | "long_text"
  | "multiple_choice"
  | "dropdown"
  | "email"
  | "number"
  | "yes_no"
  | "rating";

export type FormStatus = "draft" | "published";

export interface Choice {
  label: string;
}

/** A basic conditional-branching rule: if the answer equals `value`, jump to
 *  the target question (`to` = a question id, or END_TARGET for the end). */
export interface LogicRule {
  value: string;
  to: string;
}

/** Sentinel target meaning "jump straight to the thank-you screen". */
export const END_TARGET = "__end__";

export interface QuestionOptions {
  choices?: Choice[];
  allow_multiple?: boolean;
  max?: number; // rating scale
  logic?: LogicRule[]; // basic conditional branching (bonus)
  [key: string]: unknown;
}

export interface Question {
  id: string;
  type: QuestionType;
  title: string;
  description?: string | null;
  required: boolean;
  order: number;
  options: QuestionOptions;
}

export interface ThankYouSettings {
  title?: string;
  message?: string;
}

export interface FormSettings {
  theme?: string;
  thank_you?: ThankYouSettings;
  [key: string]: unknown;
}

export interface Form {
  id: string;
  title: string;
  description?: string | null;
  status: FormStatus;
  settings: FormSettings;
  created_at: string;
  updated_at: string;
  published_at?: string | null;
  questions: Question[];
}

export interface FormSummary {
  id: string;
  title: string;
  description?: string | null;
  status: FormStatus;
  created_at: string;
  updated_at: string;
  question_count: number;
  response_count: number;
  completed_count: number;
}

export interface Answer {
  question_id: string;
  value: unknown;
}

export interface FormResponse {
  id: string;
  form_id: string;
  completed: boolean;
  created_at: string;
  submitted_at?: string | null;
  answers: Answer[];
}

export interface QuestionStat {
  question_id: string;
  title: string;
  type: QuestionType;
  answered: number;
  breakdown: Record<string, number>;
  average?: number | null;
}

export interface FormStats {
  form_id: string;
  total_views: number;
  total_submissions: number;
  completion_rate: number;
  questions: QuestionStat[];
}
