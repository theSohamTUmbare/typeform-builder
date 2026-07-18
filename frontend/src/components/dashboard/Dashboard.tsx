"use client";

import { motion } from "framer-motion";
import {
  BarChart3,
  Copy,
  FileText,
  Link2,
  MoreHorizontal,
  Pencil,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { api, ApiError } from "@/lib/api";
import type { FormSummary } from "@/lib/types";
import { timeAgo } from "@/lib/utils";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { DropdownMenu, MenuItem } from "@/components/ui/DropdownMenu";
import { Header } from "@/components/ui/Header";
import { Modal } from "@/components/ui/Modal";

export function Dashboard() {
  const router = useRouter();
  const [forms, setForms] = useState<FormSummary[] | null>(null);
  const [createOpen, setCreateOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [creating, setCreating] = useState(false);
  const [renameTarget, setRenameTarget] = useState<FormSummary | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<FormSummary | null>(null);

  async function load() {
    try {
      setForms(await api.listForms());
    } catch (e) {
      toast.error("Could not load forms. Is the backend running?");
      setForms([]);
    }
  }

  useEffect(() => {
    load();
  }, []);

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
      await api.updateForm(renameTarget.id, { title: renameValue.trim() || "Untitled form" });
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
      const msg = e instanceof ApiError ? e.message : "Action failed";
      toast.error(msg);
    }
  }

  function copyLink(form: FormSummary) {
    const url = `${window.location.origin}/f/${form.id}`;
    navigator.clipboard.writeText(url);
    toast.success("Public link copied to clipboard");
  }

  return (
    <div className="min-h-screen">
      <Header>
        <button className="btn-primary" onClick={() => { setNewTitle(""); setCreateOpen(true); }}>
          <Plus size={16} /> Create form
        </button>
      </Header>

      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-6">
          <h1 className="text-2xl font-bold">My forms</h1>
          <p className="text-sm text-neutral-500 dark:text-neutral-400">
            Build, publish, and collect responses.
          </p>
        </div>

        {forms === null ? (
          <SkeletonGrid />
        ) : forms.length === 0 ? (
          <EmptyState onCreate={() => setCreateOpen(true)} />
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
                  <DropdownMenu
                    trigger={
                      <span className="btn-ghost h-8 w-8 !px-0" aria-label="Form actions">
                        <MoreHorizontal size={18} />
                      </span>
                    }
                  >
                    {(close) => (
                      <>
                        <MenuItem onClick={() => { close(); router.push(`/forms/${form.id}/edit`); }}>
                          <Pencil size={15} /> Edit
                        </MenuItem>
                        <MenuItem onClick={() => { close(); router.push(`/forms/${form.id}/results`); }}>
                          <BarChart3 size={15} /> Results
                        </MenuItem>
                        <MenuItem onClick={() => { close(); togglePublish(form); }}>
                          <Send size={15} /> {form.status === "published" ? "Unpublish" : "Publish"}
                        </MenuItem>
                        {form.status === "published" && (
                          <MenuItem onClick={() => { close(); copyLink(form); }}>
                            <Link2 size={15} /> Copy link
                          </MenuItem>
                        )}
                        <MenuItem onClick={() => { close(); handleDuplicate(form); }}>
                          <Copy size={15} /> Duplicate
                        </MenuItem>
                        <MenuItem onClick={() => { close(); setRenameTarget(form); setRenameValue(form.title); }}>
                          <Pencil size={15} /> Rename
                        </MenuItem>
                        <MenuItem destructive onClick={() => { close(); setDeleteTarget(form); }}>
                          <Trash2 size={15} /> Delete
                        </MenuItem>
                      </>
                    )}
                  </DropdownMenu>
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
                  <span>
                    {form.question_count} Q · {form.response_count} responses
                  </span>
                </div>
                <p className="mt-1 text-[11px] text-neutral-400">
                  Updated {timeAgo(form.updated_at)}
                </p>
              </motion.div>
            ))}
          </div>
        )}
      </main>

      {/* Create modal */}
      <Modal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        title="Create a new form"
        footer={
          <>
            <button className="btn-ghost" onClick={() => setCreateOpen(false)}>Cancel</button>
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
            <button className="btn-ghost" onClick={() => setRenameTarget(null)}>Cancel</button>
            <button className="btn-primary" onClick={handleRename}>Save</button>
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

function EmptyState({ onCreate }: { onCreate: () => void }) {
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

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="card h-40 animate-pulse p-5">
          <div className="h-10 w-10 rounded-lg bg-neutral-100 dark:bg-neutral-800" />
          <div className="mt-4 h-4 w-2/3 rounded bg-neutral-100 dark:bg-neutral-800" />
          <div className="mt-2 h-3 w-1/2 rounded bg-neutral-100 dark:bg-neutral-800" />
        </div>
      ))}
    </div>
  );
}
