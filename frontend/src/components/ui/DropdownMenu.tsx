"use client";

import { useEffect, useRef, useState } from "react";

interface DropdownMenuProps {
  trigger: React.ReactNode;
  children: (close: () => void) => React.ReactNode;
  align?: "left" | "right";
  /** Open the menu above the trigger instead of below (e.g. when the trigger
   *  sits at the bottom of a scroll container). "auto" flips to "up" when
   *  there isn't enough room below. */
  direction?: "up" | "down" | "auto";
}

/** Minimal click-outside dropdown used for the per-form action menus. */
export function DropdownMenu({
  trigger,
  children,
  align = "right",
  direction = "down",
}: DropdownMenuProps) {
  const [open, setOpen] = useState(false);
  const [openUp, setOpenUp] = useState(direction === "up");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  // Decide flip direction when opening.
  useEffect(() => {
    if (!open) return;
    if (direction === "up") return setOpenUp(true);
    if (direction === "down") return setOpenUp(false);
    // auto: flip up when the trigger is in the lower third of the viewport.
    const rect = ref.current?.getBoundingClientRect();
    if (rect) setOpenUp(rect.bottom > window.innerHeight - 320);
  }, [open, direction]);

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-haspopup="menu" aria-expanded={open}>
        {trigger}
      </button>
      {open && (
        <div
          role="menu"
          className={`absolute ${align === "right" ? "right-0" : "left-0"} ${
            openUp ? "bottom-full mb-1" : "top-full mt-1"
          } z-40 max-h-[70vh] min-w-[11rem] overflow-y-auto rounded-lg border border-neutral-200 bg-white py-1 shadow-lg animate-fade-in dark:border-neutral-800 dark:bg-neutral-900`}
        >
          {children(() => setOpen(false))}
        </div>
      )}
    </div>
  );
}

export function MenuItem({
  onClick,
  children,
  destructive = false,
}: {
  onClick: () => void;
  children: React.ReactNode;
  destructive?: boolean;
}) {
  return (
    <button
      role="menuitem"
      onClick={onClick}
      className={`flex w-full items-center gap-2 px-3 py-2 text-left text-sm transition-colors hover:bg-neutral-100 dark:hover:bg-neutral-800 ${
        destructive
          ? "text-red-600 dark:text-red-400"
          : "text-neutral-700 dark:text-neutral-200"
      }`}
    >
      {children}
    </button>
  );
}
