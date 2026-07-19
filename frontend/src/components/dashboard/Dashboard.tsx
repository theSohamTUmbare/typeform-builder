"use client";

import { motion } from "framer-motion";
import {
  BarChart3,
  Copy,
  FileText,
  LayoutGrid,
  Link2,
  List,
  MoreHorizontal,
  Pencil,
  Plus,
  Send,
  Trash2,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";

import { api, ApiError } from "@/lib/api";
import type { FormSummary } from "@/lib/types";
import { timeAgo } from "@/lib/utils";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DropdownMenu, MenuItem } from "@/components/ui/DropdownMenu";
import { Modal } from "@/components/ui/Modal";
import { Sidebar } from "./Sidebar";

type View = "list" | "grid";

export function Dashboard() {
  const router = useRouter();
  const [forms, setForms] = useState<FormSummary[] | null>(null);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<View>("list");
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [renameTarget, setRenameTarget] = useState<FormSummary | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<FormSummary | null>(null);

  async function load() {
    try {
      setForms(await api.listForms());
    } catch {
      toast.error("Could not load forms. Is the backend running?");
      setForms([]);
    }
  }

  useEffect(() => {
    load();
    const saved = typeof window !== "undefined" ? localStorage.getItem("view") : null;
    if (saved === "grid" || saved === "list") setView(saved);
  }, []);

  function changeView(v: View) {
    setView(v);
    localStorage.setItem("view", v);
  }

  const filtered = useMemo(() => {
    if (!forms) return null;
    const q = search.trim().toLowerCase();
    return q ? forms.filter((f) => f.title.toLowerCase().includes(q)) : forms;
  }, [forms, search]);

  const totalResponses = useMemo(
    () => (forms ? forms.reduce((sum, f) => sum + f.completed_count, 0) : 0),
    [forms],
  );

  function openCreate() {
    setNewTitle("");
    setCreateOpen(true);
  }

  async function handleCreate() {
    setCreating(true);
    try {
      const form = await api.createForm({ title: newTitle.trim() || "Untitled form" });
      toast.success("Form created");
      router.push(`/forms/${form.id}/edit`);
    } catch {
      toast.error("Failed to create form");
      setCreating(false);
    }
  }

  async function handleDuplicate(form: FormSummary) {
    try {
      await api.duplicateForm(form.id);
      toast.success("Form duplicated");
      load();
    } catch {
      toast.error("Failed to duplicate");
    }
  }

  async function handleRename() {
    if (!renameTarget) return;
    try {
      await api.updateForm(renameTarget.id, {
        title: renameValue.trim() || "Untitled form",
      });
      toast.success("Renamed");
      setRenameTarget(null);
      load();
    } catch {
      toast.error("Failed to rename");
    }
  }

  async function handleDelete() {
    if (!deleteTarget) return;
    try {
      await api.deleteForm(deleteTarget.id);
      toast.success("Form deleted");
      setDeleteTarget(null);
      load();
    } catch {
      toast.error("Failed to delete");
    }
  }

  async function togglePublish(form: FormSummary) {
    try {
      if (form.status === "published") {
        await api.unpublishForm(form.id);
        toast.success("Form unpublished");
      } else {
        await api.publishForm(form.id);
        toast.success("Form published");
      }
      load();
    } catch (e) {
      toast.error(e instanceof ApiError ? e.message : "Action failed");
    }
  }

  function copyLink(form: FormSummary) {
    navigator.clipboard.writeText(`${window.location.origin}/f/${form.id}`);
    toast.success("Public link copied to clipboard");
  }

  const actions = {
    edit: (f: FormSummary) => router.push(`/forms/${f.id}/edit`),
    results: (f: FormSummary) => router.push(`/forms/${f.id}/results`),
    publish: togglePublish,
    copyLink,
    duplicate: handleDuplicate,
    rename: (f: FormSummary) => {
      setRenameTarget(f);
      setRenameValue(f.title);
    },
    remove: (f: FormSummary) => setDeleteTarget(f),
  };

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar
        search={search}
        onSearch={setSearch}
        onCreate={openCreate}
        formCount={forms?.length ?? 0}
        responsesCollected={totalResponses}
      />

      <div className="flex flex-1 flex-col overflow-hidden">
        {/* Workspace header */}
        <div className="flex items-center justify-between border-b border-neutral-200 px-6 py-4 dark:border-neutral-800">
          <div className="flex items-center gap-3">
            <h1 className="text-xl font-bold">My workspace</h1>
            <button className="btn-ghost !px-2 text-sm text-neutral-500" disabled title="Coming soon">
              <UserPlus size={15} /> Invite
            </button>
          </div>
          <ViewToggle view={view} onChange={changeView} />
        </div>

        <main className="flex-1 overflow-y-auto px-6 py-6">
          {filtered === null ? (
            <SkeletonList />
          ) : filtered.length === 0 ? (
            <EmptyState hasQuery={!!search.trim()} onCreate={openCreate} />
          ) : view === "list" ? (
            <ListView forms={filtered} actions={actions} />
          ) : (
            <GridView forms={filtered} actions={actions} />
          )}
        </main>
      </div>

      {/* Create modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a new form"
        footer={
          <>
            <button className="btn-ghost" onClick={() => setCreateOpen(false)}>
              Cancel
            </button>
            <button className="btn-primary" disabled={creating} onClick={handleCreate}>
              {creating ? "Creating…" : "Create"}
            </button>
          </>
        }
      >
        <label className="mb-1 block text-sm font-medium">Form title</label>
        <input
          autoFocus
          className="input"
          placeholder="e.g. Customer feedback"
          value={newTitle}
          onChange={(e) => setNewTitle(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleCreate()}
        />
      </Modal>

      {/* Rename modal */}
      <Modal
        open={!!renameTarget}
        onClose={() => setRenameTarget(null)}
        title="Rename form"
        footer={
          <>
            <button className="btn-ghost" onClick={() => setRenameTarget(null)}>
              Cancel
            </button>
            <button className="btn-primary" onClick={handleRename}>
              Save
            </button>
          </>
        }
      >
        <input
          autoFocus
          className="input"
          value={renameValue}
          onChange={(e) => setRenameValue(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleRename()}
        />
      </Modal>

      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete form?"
        message={`"${deleteTarget?.title}" and all its responses will be permanently deleted. This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}

type Actions = {
  edit: (f: FormSummary) => void;
  results: (f: FormSummary) => void;
  publish: (f: FormSummary) => void;
  copyLink: (f: FormSummary) => void;
  duplicate: (f: FormSummary) => void;
  rename: (f: FormSummary) => void;
  remove: (f: FormSummary) => void;
};

function ActionsMenu({ form, actions }: { form: FormSummary; actions: Actions }) {
  return (
    <DropdownMenu
      direction="auto"
      trigger={
        <span className="btn-ghost h-8 w-8 !px-0" aria-label="Form actions">
          <MoreHorizontal size={18} />
        </span>
      }
    >
      {(close) => (
        <>
          <MenuItem onClick={() => { close(); actions.edit(form); }}>
            <Pencil size={15} /> Edit
          </MenuItem>
          <MenuItem onClick={() => { close(); actions.results(form); }}>
            <BarChart3 size={15} /> Results
          </MenuItem>
          <MenuItem onClick={() => { close(); actions.publish(form); }}>
            <Send size={15} /> {form.status === "published" ? "Unpublish" : "Publish"}
          </MenuItem>
          {form.status === "published" && (
            <MenuItem onClick={() => { close(); actions.copyLink(form); }}>
              <Link2 size={15} /> Copy link
            </MenuItem>
          )}
          <MenuItem onClick={() => { close(); actions.duplicate(form); }}>
            <Copy size={15} /> Duplicate
          </MenuItem>
          <MenuItem onClick={() => { close(); actions.rename(form); }}>
            <Pencil size={15} /> Rename
          </MenuItem>
          <MenuItem destructive onClick={() => { close(); actions.remove(form); }}>
            <Trash2 size={15} /> Delete
          </MenuItem>
        </>
      )}
    </DropdownMenu>
  );
}

function ViewToggle({ view, onChange }: { view: View; onChange: (v: View) => void }) {
  return (
    <div className="flex items-center gap-1 rounded-lg border border-neutral-200 p-0.5 dark:border-neutral-700">
      <button
        onClick={() => onChange("list")}
        className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm transition-colors ${
          view === "list"
            ? "bg-neutral-100 font-medium dark:bg-neutral-800"
            : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
        }`}
      >
        <List size={15} /> List
      </button>
      <button
        onClick={() => onChange("grid")}
        className={`flex items-center gap-1.5 rounded-md px-2.5 py-1 text-sm transition-colors ${
          view === "grid"
            ? "bg-neutral-100 font-medium dark:bg-neutral-800"
            : "text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
        }`}
      >
        <LayoutGrid size={15} /> Grid
      </button>
    </div>
  );
}

function ListView({ forms, actions }: { forms: FormSummary[]; actions: Actions }) {
  return (
    // No overflow-hidden here: it would clip each row's action-menu popover,
    // which needs to render outside the row's own bounds.
    <div>
      {/* Column header */}
      <div className="hidden grid-cols-[1fr_100px_100px_140px_40px] items-center gap-4 border-b border-neutral-200 px-3 pb-2 text-xs font-medium uppercase tracking-wide text-neutral-400 dark:border-neutral-800 sm:grid">
        <span>Name</span>
        <span className="text-right">Responses</span>
        <span className="text-right">Completed</span>
        <span className="text-right">Updated</span>
        <span />
      </div>

      {forms.map((form) => (
        <div
          key={form.id}
          className="group grid grid-cols-[1fr_auto] items-center gap-4 border-b border-neutral-100 px-3 py-3 transition-colors hover:bg-neutral-50 dark:border-neutral-800/60 dark:hover:bg-neutral-900 sm:grid-cols-[1fr_100px_100px_140px_40px]"
        >
          <Link href={`/forms/${form.id}/edit`} className="flex min-w-0 items-center gap-3">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-neutral-100 text-neutral-500 dark:bg-neutral-800">
              <FileText size={16} />
            </span>
            <span className="min-w-0">
              <span className="flex items-center gap-2">
                <span className="truncate font-medium group-hover:text-accent">
                  {form.title}
                </span>
                <StatusDot status={form.status} />
              </span>
              <span className="block truncate text-xs text-neutral-400">
                {form.question_count} question{form.question_count === 1 ? "" : "s"}
              </span>
            </span>
          </Link>
          <span className="hidden text-right text-sm tabular-nums text-neutral-600 dark:text-neutral-300 sm:block">
            {form.response_count}
          </span>
          <span className="hidden text-right text-sm tabular-nums text-neutral-600 dark:text-neutral-300 sm:block">
            {form.completed_count}
          </span>
          <span className="hidden text-right text-xs text-neutral-400 sm:block">
            {timeAgo(form.updated_at)}
          </span>
          <div className="flex justify-end">
            <ActionsMenu form={form} actions={actions} />
          </div>
        </div>
      ))}
    </div>
  );
}

function GridView({ forms, actions }: { forms: FormSummary[]; actions: Actions }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {forms.map((form, i) => (
        <motion.div
          key={form.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: i * 0.03 }}
          className="card group flex flex-col p-5"
        >
          <div className="mb-3 flex items-start justify-between">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-neutral-100 text-neutral-500 dark:bg-neutral-800">
              <FileText size={18} />
            </div>
            <ActionsMenu form={form} actions={actions} />
          </div>
          <Link href={`/forms/${form.id}/edit`} className="flex-1">
            <h3 className="mb-1 line-clamp-2 font-semibold group-hover:text-accent">
              {form.title}
            </h3>
            {form.description && (
              <p className="line-clamp-2 text-sm text-neutral-500 dark:text-neutral-400">
                {form.description}
              </p>
            )}
          </Link>
          <div className="mt-4 flex items-center justify-between border-t border-neutral-100 pt-3 text-xs text-neutral-500 dark:border-neutral-800 dark:text-neutral-400">
            <StatusBadge status={form.status} />
            <span>{form.completed_count} responses</span>
          </div>
          <p className="mt-1 text-[11px] text-neutral-400">Updated {timeAgo(form.updated_at)}</p>
        </motion.div>
      ))}
    </div>
  );
}

function StatusDot({ status }: { status: "draft" | "published" }) {
  return (
    <span
      className={`inline-block h-2 w-2 shrink-0 rounded-full ${
        status === "published" ? "bg-green-500" : "bg-neutral-300 dark:bg-neutral-600"
      }`}
      title={status === "published" ? "Published" : "Draft"}
    />
  );
}

function StatusBadge({ status }: { status: "draft" | "published" }) {
  return status === "published" ? (
    <span className="inline-flex items-center gap-1 rounded-full bg-green-100 px-2 py-0.5 font-medium text-green-700 dark:bg-green-900/40 dark:text-green-300">
      <span className="h-1.5 w-1.5 rounded-full bg-green-500" /> Published
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 rounded-full bg-neutral-100 px-2 py-0.5 font-medium text-neutral-600 dark:bg-neutral-800 dark:text-neutral-300">
      <span className="h-1.5 w-1.5 rounded-full bg-neutral-400" /> Draft
    </span>
  );
}

function EmptyState({ hasQuery, onCreate }: { hasQuery: boolean; onCreate: () => void }) {
  if (hasQuery) {
    return (
      <div className="py-20 text-center text-sm text-neutral-400">
        No forms match your search.
      </div>
    );
  }
  return (
    <div className="card flex flex-col items-center justify-center gap-3 py-20 text-center">
      <div className="flex h-14 w-14 items-center justify-center rounded-full bg-neutral-100 text-neutral-400 dark:bg-neutral-800">
        <FileText size={24} />
      </div>
      <h3 className="text-lg font-semibold">No forms yet</h3>
      <p className="max-w-sm text-sm text-neutral-500 dark:text-neutral-400">
        Create your first form to start collecting responses.
      </p>
      <button className="btn-primary mt-2" onClick={onCreate}>
        <Plus size={16} /> Create form
      </button>
    </div>
  );
}

function SkeletonList() {
  return (
    <div className="space-y-2">
      {Array.from({ length: 5 }).map((_, i) => (
        <div key={i} className="flex items-center gap-3 px-3 py-3">
          <div className="h-9 w-9 animate-pulse rounded-md bg-neutral-100 dark:bg-neutral-800" />
          <div className="h-4 w-48 animate-pulse rounded bg-neutral-100 dark:bg-neutral-800" />
        </div>
      ))}
    </div>
  );
}
