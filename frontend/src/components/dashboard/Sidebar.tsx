"use client";

import { ChevronDown, FolderClosed, Plus, Search } from "lucide-react";

import { ThemeToggle } from "@/components/ui/ThemeToggle";

interface SidebarProps {
  search: string;
  onSearch: (v: string) => void;
  onCreate: () => void;
  formCount: number;
  responsesCollected: number;
}

/**
 * Left navigation rail modeled on Typeform's workspace sidebar: workspace
 * switcher, create button, search, the "Workspaces" list, and a response-quota
 * footer.
 */
export function Sidebar({
  search,
  onSearch,
  onCreate,
  formCount,
  responsesCollected,
}: SidebarProps) {
  const quota = 100;
  const pct = Math.min(100, Math.round((responsesCollected / quota) * 100));

  return (
    <aside className="flex h-screen w-64 shrink-0 flex-col border-r border-neutral-200 bg-neutral-50 dark:border-neutral-800 dark:bg-neutral-900/40">
      {/* Workspace switcher */}
      <div className="flex items-center gap-2 px-4 py-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-md bg-neutral-900 text-sm font-semibold text-white dark:bg-white dark:text-neutral-900">
          T
        </span>
        <span className="flex-1 truncate text-sm font-semibold">Typeform</span>
        <ChevronDown size={15} className="text-neutral-400" />
      </div>

      <div className="px-3">
        <button className="btn-primary w-full" onClick={onCreate}>
          <Plus size={16} /> Create form
        </button>
      </div>

      {/* Search */}
      <div className="px-3 py-3">
        <div className="relative">
          <Search
            size={15}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-neutral-400"
          />
          <input
            className="input py-1.5 pl-8 text-sm"
            placeholder="Search"
            value={search}
            onChange={(e) => onSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Workspaces */}
      <div className="px-3">
        <div className="mb-1 flex items-center justify-between px-1 text-xs font-semibold uppercase tracking-wide text-neutral-400">
          <span>Workspaces</span>
        </div>
        <div className="flex items-center gap-2 rounded-lg bg-neutral-200/60 px-2 py-2 text-sm font-medium dark:bg-neutral-800">
          <FolderClosed size={15} className="text-neutral-500" />
          <span className="flex-1 truncate">My workspace</span>
          <span className="text-xs text-neutral-400">{formCount}</span>
        </div>
      </div>

      <div className="flex-1" />

      {/* Response quota footer */}
      <div className="border-t border-neutral-200 px-4 py-3 dark:border-neutral-800">
        <p className="mb-1 text-xs font-medium text-neutral-500">Responses collected</p>
        <div className="mb-1.5 h-1.5 overflow-hidden rounded-full bg-neutral-200 dark:bg-neutral-800">
          <div className="h-full rounded-full bg-accent" style={{ width: `${pct}%` }} />
        </div>
        <div className="flex items-center justify-between">
          <span className="text-xs text-neutral-500">
            <span className="font-semibold text-neutral-700 dark:text-neutral-200">
              {responsesCollected}
            </span>{" "}
            / {quota}
          </span>
          <ThemeToggle />
        </div>
      </div>
    </aside>
  );
}
