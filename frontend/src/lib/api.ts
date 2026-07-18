// Thin typed client over the FastAPI backend. One function per endpoint so
// components never build URLs or handle fetch boilerplate themselves.
import type {
  Form,
  FormResponse,
  FormStats,
  FormSummary,
  Question,
  QuestionType,
} from "./types";

const BASE_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") || "http://localhost:8000";

export class ApiError extends Error {
  status: number;
  detail: unknown;
  constructor(status: number, detail: unknown, message: string) {
    super(message);
    this.status = status;
    this.detail = detail;
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers || {}),
    },
    cache: "no-store",
  });

  if (!res.ok) {
    let detail: unknown = null;
    try {
      const body = await res.json();
      detail = body?.detail ?? body;
    } catch {
      /* non-JSON error body */
    }
    const message =
      typeof detail === "string" ? detail : `Request failed (${res.status})`;
    throw new ApiError(res.status, detail, message);
  }

  if (res.status === 204) return undefined as T;
  return (await res.json()) as T;
}

// ---- Forms (creator) ------------------------------------------------------ //
export const api = {
  listForms: () => request<FormSummary[]>("/api/forms"),

  getForm: (id: string) => request<Form>(`/api/forms/${id}`),

  createForm: (payload: { title?: string; description?: string }) =>
    request<Form>("/api/forms", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateForm: (
    id: string,
    payload: { title?: string; description?: string; settings?: Record<string, unknown> },
  ) =>
    request<Form>(`/api/forms/${id}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteForm: (id: string) =>
    request<void>(`/api/forms/${id}`, { method: "DELETE" }),

  duplicateForm: (id: string) =>
    request<Form>(`/api/forms/${id}/duplicate`, { method: "POST" }),

  publishForm: (id: string) =>
    request<Form>(`/api/forms/${id}/publish`, { method: "POST" }),

  unpublishForm: (id: string) =>
    request<Form>(`/api/forms/${id}/unpublish`, { method: "POST" }),

  // ---- Questions ---------------------------------------------------------- //
  addQuestion: (
    formId: string,
    payload: {
      type: QuestionType;
      title?: string;
      description?: string | null;
      required?: boolean;
      options?: Record<string, unknown>;
    },
  ) =>
    request<Question>(`/api/forms/${formId}/questions`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  updateQuestion: (
    questionId: string,
    payload: Partial<{
      type: QuestionType;
      title: string;
      description: string | null;
      required: boolean;
      options: Record<string, unknown>;
    }>,
  ) =>
    request<Question>(`/api/questions/${questionId}`, {
      method: "PATCH",
      body: JSON.stringify(payload),
    }),

  deleteQuestion: (questionId: string) =>
    request<void>(`/api/questions/${questionId}`, { method: "DELETE" }),

  reorderQuestions: (formId: string, questionIds: string[]) =>
    request<Question[]>(`/api/forms/${formId}/questions/reorder`, {
      method: "POST",
      body: JSON.stringify({ question_ids: questionIds }),
    }),

  // ---- Public (respondent) ------------------------------------------------ //
  getPublicForm: (id: string) => request<Form>(`/api/public/forms/${id}`),

  startResponse: (formId: string) =>
    request<{ id: string }>(`/api/public/forms/${formId}/start`, {
      method: "POST",
    }),

  submitResponse: (
    formId: string,
    answers: { question_id: string; value: unknown }[],
    responseId?: string,
  ) =>
    request<FormResponse>(
      `/api/public/forms/${formId}/submit${responseId ? `?response_id=${responseId}` : ""}`,
      {
        method: "POST",
        body: JSON.stringify({ answers }),
      },
    ),

  // ---- Results ------------------------------------------------------------ //
  listResponses: (formId: string) =>
    request<FormResponse[]>(`/api/forms/${formId}/responses`),

  getStats: (formId: string) => request<FormStats>(`/api/forms/${formId}/stats`),

  csvUrl: (formId: string) => `${BASE_URL}/api/forms/${formId}/responses.csv`,
};
