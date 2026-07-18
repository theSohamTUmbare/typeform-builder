"use client";

import {
  ArrowLeft,
  BarChart3,
  CalendarDays,
  Download,
  Loader2,
  MonitorSmartphone,
  Pencil,
  Table2,
  type LucideIcon,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { api } from "@/lib/api";
import { QUESTION_TYPE_MAP } from "@/lib/questionTypes";
import type { Form, FormResponse, FormStats } from "@/lib/types";
import { displayValue, formatDate } from "@/lib/utils";
import { Logo } from "@/components/ui/Logo";
import { Modal } from "@/components/ui/Modal";
import { ThemeToggle } from "@/components/ui/ThemeToggle";

type Tab = "summary" | "responses";

export function ResultsView({ formId }: { formId: string }) {
  const [form, setForm] = useState<Form | null>(null);
  const [stats, setStats] = useState<FormStats | null>(null);
  const [responses, setResponses] = useState<FormResponse[] | null>(null);
  const [tab, setTab] = useState<Tab>("summary");
  const [active, setActive] = useState<FormResponse | null>(null);

  useEffect(() => {
    Promise.all([
      api.getForm(formId),
      api.getStats(formId),
      api.listResponses(formId),
    ])
      .then(([f, s, r]) => {
        setForm(f);
        setStats(s);
        setResponses(r);
      })
      .catch(() => toast.error("Could not load results"));
  }, [formId]);

  if (!form || !stats || !responses) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <Loader2 className="animate-spin text-neutral-400" />
      </div>
    );
  }

  const titleById = Object.fromEntries(form.questions.map((q) => [q.id, q.title]));

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-neutral-200 bg-white/80 px-4 backdrop-blur dark:border-neutral-800 dark:bg-neutral-950/80">
        <div className="flex items-center gap-3">
          <Link href="/" className="btn-ghost h-9 w-9 !px-0" aria-label="Back">
            <ArrowLeft size={18} />
          </Link>
          <Logo />
          <span className="hidden text-sm text-neutral-400 sm:inline">/ {form.title}</span>
        </div>
        <div className="flex items-center gap-2">
          <Link href={`/forms/${form.id}/edit`} className="btn-ghost">
            <Pencil size={16} /> <span className="hidden sm:inline">Edit</span>
          </Link>
          <a href={api.csvUrl(form.id)} className="btn-outline" download>
            <Download size={16} /> <span className="hidden sm:inline">Export CSV</span>
          </a>
          <ThemeToggle />
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8">
        {/* Filter placeholders (mocked, like Typeform's Results header) */}
        <div className="mb-6 flex flex-wrap gap-2">
          <FilterChip icon={CalendarDays} label="All time" />
          <FilterChip icon={MonitorSmartphone} label="All devices" />
        </div>

        {/* Big picture stat row */}
        <h2 className="text-xl font-bold">Big picture</h2>
        <div className="mt-4 flex flex-wrap gap-x-12 gap-y-6 border-b border-neutral-200 pb-8 dark:border-neutral-800">
          <BigStat label="Starts" value={stats.total_views} />
          <BigStat label="Submissions" value={stats.total_submissions} />
          <BigStat label="Completion rate" value={`${stats.completion_rate}%`} />
          <BigStat label="Questions" value={form.questions.length} />
        </div>

        {/* Tabs */}
        <div className="mt-8 flex gap-1 border-b border-neutral-200 dark:border-neutral-800">
          <TabButton active={tab === "summary"} onClick={() => setTab("summary")}>
            <BarChart3 size={16} /> Summary
          </TabButton>
          <TabButton active={tab === "responses"} onClick={() => setTab("responses")}>
            <Table2 size={16} /> Responses ({responses.length})
          </TabButton>
        </div>

        {tab === "summary" ? (
          <SummaryTab stats={stats} />
        ) : (
          <ResponsesTab
            form={form}
            responses={responses}
            onOpen={(r) => setActive(r)}
          />
        )}
      </main>

      {/* Individual response modal */}
      <Modal open={!!active} onClose={() => setActive(null)} title="Response details">
        {active && (
          <div className="space-y-4">
            <p className="text-xs text-neutral-400">
              Submitted {active.submitted_at ? formatDate(active.submitted_at) : "—"}
            </p>
            {form.questions.map((q) => {
              const ans = active.answers.find((a) => a.question_id === q.id);
              return (
                <div key={q.id}>
                  <p className="text-sm font-medium">{q.title || "Untitled"}</p>
                  <p className="text-sm text-neutral-600 dark:text-neutral-300">
                    {displayValue(ans?.value)}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </Modal>
    </div>
  );
}

function BigStat({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <p className="text-sm text-neutral-500 dark:text-neutral-400">{label}</p>
      <p className="mt-1 text-4xl font-bold tabular-nums">{value}</p>
    </div>
  );
}

function FilterChip({ icon: Icon, label }: { icon: LucideIcon; label: string }) {
  return (
    <span
      className="inline-flex cursor-default items-center gap-2 rounded-lg border border-neutral-200 bg-white px-3 py-1.5 text-sm text-neutral-600 dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-300"
      title="Coming soon"
    >
      <Icon size={15} /> {label}
    </span>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 border-b-2 px-4 py-2 text-sm font-medium transition-colors ${
        active
          ? "border-accent text-accent"
          : "border-transparent text-neutral-500 hover:text-neutral-800 dark:hover:text-neutral-200"
      }`}
    >
      {children}
    </button>
  );
}

function SummaryTab({ stats }: { stats: FormStats }) {
  return (
    <div className="mt-6 space-y-4">
      {stats.questions.map((q) => {
        const meta = QUESTION_TYPE_MAP[q.type];
        const total = Object.values(q.breakdown).reduce((a, b) => a + b, 0);
        const hasBreakdown = Object.keys(q.breakdown).length > 0;
        return (
          <div key={q.question_id} className="card p-5">
            <div className="mb-3 flex items-start justify-between gap-4">
              <h3 className="font-semibold">{q.title || "Untitled question"}</h3>
              <span className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 text-xs font-medium ${meta.color}`}>
                <meta.icon size={12} /> {meta.label}
              </span>
            </div>
            <p className="mb-3 text-xs text-neutral-400">
              {q.answered} response{q.answered === 1 ? "" : "s"}
              {q.average !== null && q.average !== undefined && (
                <> · average {q.average}</>
              )}
            </p>

            {hasBreakdown ? (
              <div className="space-y-2">
                {Object.entries(q.breakdown)
                  .sort((a, b) => b[1] - a[1])
                  .map(([label, count]) => {
                    const pct = total ? Math.round((count / total) * 100) : 0;
                    return (
                      <div key={label}>
                        <div className="mb-1 flex justify-between text-sm">
                          <span className="capitalize">{label}</span>
                          <span className="text-neutral-400">
                            {count} · {pct}%
                          </span>
                        </div>
                        <div className="h-2 overflow-hidden rounded-full bg-neutral-100 dark:bg-neutral-800">
                          <div
                            className="h-full rounded-full bg-accent"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
              </div>
            ) : (
              <p className="text-sm text-neutral-400">
                {q.answered === 0
                  ? "No responses yet."
                  : "Open the Responses tab to read individual answers."}
              </p>
            )}
          </div>
        );
      })}
      {stats.questions.length === 0 && (
        <p className="py-10 text-center text-sm text-neutral-400">No questions.</p>
      )}
    </div>
  );
}

function ResponsesTab({
  form,
  responses,
  onOpen,
}: {
  form: Form;
  responses: FormResponse[];
  onOpen: (r: FormResponse) => void;
}) {
  if (responses.length === 0) {
    return (
      <p className="py-16 text-center text-sm text-neutral-400">
        No responses yet. Share your form to start collecting.
      </p>
    );
  }

  // Show the first few questions as columns to keep the table readable.
  const cols = form.questions.slice(0, 3);

  return (
    <div className="mt-6 overflow-x-auto">
      <table className="w-full min-w-[600px] border-collapse text-sm">
        <thead>
          <tr className="border-b border-neutral-200 text-left text-xs uppercase tracking-wide text-neutral-400 dark:border-neutral-800">
            <th className="py-2 pr-4 font-medium">Submitted</th>
            {cols.map((c) => (
              <th key={c.id} className="py-2 pr-4 font-medium">
                {c.title || "Untitled"}
              </th>
            ))}
            <th className="py-2 font-medium" />
          </tr>
        </thead>
        <tbody>
          {responses.map((r) => {
            const byId = Object.fromEntries(r.answers.map((a) => [a.question_id, a.value]));
            return (
              <tr
                key={r.id}
                className="cursor-pointer border-b border-neutral-100 hover:bg-neutral-50 dark:border-neutral-800 dark:hover:bg-neutral-900"
                onClick={() => onOpen(r)}
              >
                <td className="py-3 pr-4 text-neutral-500">
                  {r.submitted_at ? formatDate(r.submitted_at) : "—"}
                </td>
                {cols.map((c) => (
                  <td key={c.id} className="max-w-[200px] truncate py-3 pr-4">
                    {displayValue(byId[c.id])}
                  </td>
                ))}
                <td className="py-3 text-right text-xs text-accent">View</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
