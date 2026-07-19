"use client";

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { ArrowLeft, Check, Eye, Loader2, Send, Settings, Share2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";

import { api, ApiError } from "@/lib/api";
import { QUESTION_TYPE_MAP } from "@/lib/questionTypes";
import type { Form, Question, QuestionType } from "@/lib/types";
import { Modal } from "@/components/ui/Modal";
import { ThemeToggle } from "@/components/ui/ThemeToggle";
import { AddQuestionMenu } from "./AddQuestionMenu";
import { BuilderPreview } from "./BuilderPreview";
import { FormSettingsModal } from "./FormSettingsModal";
import { QuestionSettingsPanel } from "./QuestionSettingsPanel";
import { SortableQuestionItem } from "./SortableQuestionItem";

type SaveState = "idle" | "saving" | "saved";

export function Builder({ formId }: { formId: string }) {
  const router = useRouter();
  const [form, setForm] = useState<Form | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [shareOpen, setShareOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Pending edits are buffered in refs (not state) and flushed on a debounce so
  // typing stays snappy AND `flush` can read the latest values without being
  // recreated on every keystroke (which would otherwise cause a stale-closure
  // save of the previous value).
  const pendingRef = useRef<Record<string, Partial<Question>>>({});
  const pendingTitleRef = useRef<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );

  useEffect(() => {
    api
      .getForm(formId)
      .then((f) => {
        setForm(f);
        setTitle(f.title);
        setSelectedId(f.questions[0]?.id ?? null);
      })
      .catch(() => setNotFound(true));
  }, [formId]);

  const flush = useCallback(async () => {
    const patches = pendingRef.current;
    const pendingTitle = pendingTitleRef.current;
    pendingRef.current = {};
    pendingTitleRef.current = null;

    const jobs: Promise<unknown>[] = [];
    for (const [qid, patch] of Object.entries(patches)) {
      jobs.push(
        api.updateQuestion(qid, {
          title: patch.title,
          description: patch.description,
          required: patch.required,
          type: patch.type,
          options: patch.options as Record<string, unknown> | undefined,
        }),
      );
    }
    if (pendingTitle !== null) {
      jobs.push(
        api.updateForm(formId, { title: pendingTitle.trim() || "Untitled form" }),
      );
    }
    if (jobs.length === 0) return;

    setSaveState("saving");
    try {
      await Promise.all(jobs);
      setSaveState("saved");
      setTimeout(() => setSaveState("idle"), 1500);
    } catch {
      toast.error("Failed to save changes");
      setSaveState("idle");
    }
  }, [formId]);

  const scheduleSave = useCallback(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(flush, 600);
  }, [flush]);

  // Flush any pending edits on unmount so nothing is lost when navigating away.
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
      flush();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const selected = form?.questions.find((q) => q.id === selectedId) ?? null;

  function patchQuestion(patch: Partial<Question>) {
    if (!form || !selectedId) return;
    setForm({
      ...form,
      questions: form.questions.map((q) =>
        q.id === selectedId ? { ...q, ...patch } : q,
      ),
    });
    pendingRef.current[selectedId] = {
      ...pendingRef.current[selectedId],
      ...patch,
    };
    scheduleSave();
  }

  function onTitleChange(value: string) {
    setTitle(value);
    pendingTitleRef.current = value;
    scheduleSave();
  }

  async function addQuestion(type: QuestionType) {
    if (!form) return;
    const meta = QUESTION_TYPE_MAP[type];
    try {
      const q = await api.addQuestion(form.id, {
        type,
        title: "",
        required: false,
        options: meta.defaultOptions() as Record<string, unknown>,
      });
      setForm({ ...form, questions: [...form.questions, q] });
      setSelectedId(q.id);
    } catch {
      toast.error("Failed to add question");
    }
  }

  async function deleteQuestion(id: string) {
    if (!form) return;
    const remaining = form.questions.filter((q) => q.id !== id);
    setForm({ ...form, questions: remaining });
    if (selectedId === id) setSelectedId(remaining[0]?.id ?? null);
    delete pendingRef.current[id];
    try {
      await api.deleteQuestion(id);
    } catch {
      toast.error("Failed to delete question");
    }
  }

  async function onDragEnd(event: DragEndEvent) {
    const { active, over } = event;
    if (!form || !over || active.id === over.id) return;
    const oldIndex = form.questions.findIndex((q) => q.id === active.id);
    const newIndex = form.questions.findIndex((q) => q.id === over.id);
    const reordered = arrayMove(form.questions, oldIndex, newIndex);
    setForm({ ...form, questions: reordered });
    try {
      await api.reorderQuestions(form.id, reordered.map((q) => q.id));
    } catch {
      toast.error("Failed to save new order");
    }
  }

  async function togglePublish() {
    if (!form) return;
    await flush();
    try {
      if (form.status === "published") {
        const updated = await api.unpublishForm(form.id);
        setForm({ ...form, status: updated.status });
        toast.success("Form unpublished");
      } else {
        const updated = await api.publishForm(form.id);
        setForm({ ...form, status: updated.status });
        toast.success("Form published");
        setShareOpen(true);
      }
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Action failed");
    }
  }

  if (notFound) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3">
        <p className="text-lg font-semibold">Form not found</p>
        <Link href="/" className="btn-primary">Back to dashboard</Link>
      </div>
    );
  }

  if (!form) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin text-neutral-400" />
      </div>
    );
  }

  const publicUrl =
    typeof window !== "undefined" ? `${window.location.origin}/f/${form.id}` : "";

  return (
    <div className="flex h-screen flex-col">
      {/* Top bar — breadcrumb + title (left), Content/Results tabs (center),
          actions (right), mirroring Typeform's builder header. */}
      <header className="relative flex h-14 shrink-0 items-center justify-between border-b border-neutral-200 px-4 dark:border-neutral-800">
        <div className="flex min-w-0 items-center gap-2">
          <Link href="/" className="btn-ghost h-9 w-9 !px-0" aria-label="Back to forms">
            <ArrowLeft size={18} />
          </Link>
          <Link href="/" className="hidden text-sm text-neutral-400 hover:text-neutral-600 dark:hover:text-neutral-200 sm:inline">
            Forms
          </Link>
          <span className="hidden text-neutral-300 dark:text-neutral-600 sm:inline">/</span>
          <input
            className="w-40 min-w-0 rounded-md border border-transparent bg-transparent px-2 py-1 text-sm font-semibold hover:border-neutral-200 focus:border-accent focus:outline-none dark:hover:border-neutral-700 sm:w-52"
            value={title}
            onChange={(e) => onTitleChange(e.target.value)}
            aria-label="Form title"
          />
          <SaveIndicator state={saveState} />
        </div>

        {/* Center tabs */}
        <nav className="absolute left-1/2 hidden -translate-x-1/2 items-center gap-1 md:flex">
          <span className="rounded-md bg-neutral-100 px-3 py-1.5 text-sm font-medium dark:bg-neutral-800">
            Content
          </span>
          <Link
            href={`/forms/${form.id}/results`}
            className="rounded-md px-3 py-1.5 text-sm font-medium text-neutral-500 hover:bg-neutral-100 hover:text-neutral-800 dark:hover:bg-neutral-800 dark:hover:text-neutral-200"
          >
            Results
          </Link>
        </nav>

        <div className="flex items-center gap-2">
          <button
            className="btn-ghost h-9 w-9 !px-0"
            onClick={() => setSettingsOpen(true)}
            aria-label="Form settings"
            title="Form settings"
          >
            <Settings size={18} />
          </button>
          {form.status === "published" && (
            <Link href={`/f/${form.id}`} target="_blank" className="btn-ghost">
              <Eye size={16} /> <span className="hidden sm:inline">Preview</span>
            </Link>
          )}
          {form.status === "published" && (
            <button className="btn-outline" onClick={() => setShareOpen(true)}>
              <Share2 size={16} /> <span className="hidden sm:inline">Share</span>
            </button>
          )}
          <button className="btn-primary" onClick={togglePublish}>
            <Send size={16} />
            {form.status === "published" ? "Unpublish" : "Publish"}
          </button>
          <ThemeToggle />
        </div>
      </header>

      {/* Three-pane builder */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left: question list */}
        <aside className="flex w-72 shrink-0 flex-col border-r border-neutral-200 dark:border-neutral-800">
          <div className="flex items-center justify-between px-4 py-3">
            <h2 className="text-xs font-semibold uppercase tracking-wide text-neutral-500">
              Questions ({form.questions.length})
            </h2>
          </div>
          <div className="flex-1 space-y-1 overflow-y-auto px-2">
            <DndContext
              sensors={sensors}
              collisionDetection={closestCenter}
              onDragEnd={onDragEnd}
            >
              <SortableContext
                items={form.questions.map((q) => q.id)}
                strategy={verticalListSortingStrategy}
              >
                {form.questions.map((q, i) => (
                  <SortableQuestionItem
                    key={q.id}
                    question={q}
                    index={i}
                    selected={q.id === selectedId}
                    onSelect={() => setSelectedId(q.id)}
                    onDelete={() => deleteQuestion(q.id)}
                  />
                ))}
              </SortableContext>
            </DndContext>
            {form.questions.length === 0 && (
              <p className="px-2 py-8 text-center text-sm text-neutral-400">
                No questions yet. Add your first one below.
              </p>
            )}
          </div>
          <div className="border-t border-neutral-200 p-3 dark:border-neutral-800">
            <AddQuestionMenu onAdd={addQuestion} full />
          </div>
        </aside>

        {/* Center: live preview */}
        <main className="flex-1 overflow-y-auto bg-neutral-50 dark:bg-neutral-900/40">
          <BuilderPreview
            question={selected}
            index={selected ? form.questions.findIndex((q) => q.id === selected.id) : 0}
            onPatch={patchQuestion}
          />
        </main>

        {/* Right: settings */}
        <aside className="w-80 shrink-0 overflow-y-auto border-l border-neutral-200 dark:border-neutral-800">
          <QuestionSettingsPanel
            question={selected}
            questions={form.questions}
            onPatch={patchQuestion}
          />
        </aside>
      </div>

      {/* Share modal */}
      <Modal open={shareOpen} onClose={() => setShareOpen(false)} title="Share your form">
        <p className="mb-3 text-sm text-neutral-500 dark:text-neutral-400">
          Anyone with this link can fill out your form — no login required.
        </p>
        <div className="flex items-center gap-2">
          <input readOnly value={publicUrl} className="input font-mono text-xs" />
          <button
            className="btn-primary shrink-0"
            onClick={() => {
              navigator.clipboard.writeText(publicUrl);
              toast.success("Link copied");
            }}
          >
            Copy
          </button>
        </div>
        <Link
          href={`/f/${form.id}`}
          target="_blank"
          className="btn-outline mt-3 w-full"
        >
          <Eye size={16} /> Open public form
        </Link>
      </Modal>

      {/* Settings modal (real thank-you screen + placeholders) */}
      <FormSettingsModal
        open={settingsOpen}
        form={form}
        onClose={() => setSettingsOpen(false)}
        onSaved={(settings) => setForm({ ...form, settings })}
      />
    </div>
  );
}

function SaveIndicator({ state }: { state: SaveState }) {
  if (state === "saving")
    return (
      <span className="flex items-center gap-1 text-xs text-neutral-400">
        <Loader2 size={12} className="animate-spin" /> Saving…
      </span>
    );
  if (state === "saved")
    return (
      <span className="flex items-center gap-1 text-xs text-green-600">
        <Check size={12} /> Saved
      </span>
    );
  return null;
}
