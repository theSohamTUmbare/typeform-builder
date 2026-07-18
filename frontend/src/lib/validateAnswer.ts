// Client-side validation used by the respondent flow for instant feedback.
// Mirrors the server rules in backend/app/validation.py; the server remains the
// source of truth and re-validates every submission.
import type { Question } from "./types";

const EMAIL_RE = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;

function isBlank(value: unknown): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === "string" && value.trim() === "") return true;
  if (Array.isArray(value) && value.length === 0) return true;
  return false;
}

/** Returns an error message if invalid, or null when the answer is acceptable. */
export function validateAnswer(question: Question, value: unknown): string | null {
  if (isBlank(value)) {
    return question.required ? "This question is required." : null;
  }

  switch (question.type) {
    case "email":
      if (typeof value !== "string" || !EMAIL_RE.test(value.trim())) {
        return "Please enter a valid email address.";
      }
      break;
    case "number":
      if (isNaN(Number(value))) return "Please enter a valid number.";
      break;
    case "rating": {
      const max = Number(question.options.max ?? 5);
      const n = Number(value);
      if (isNaN(n) || n < 1 || n > max) return "Please provide a rating.";
      break;
    }
  }
  return null;
}
