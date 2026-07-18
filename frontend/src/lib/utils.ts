import { clsx, type ClassValue } from "clsx";

/** Tailwind-friendly conditional className joiner. */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

/** "3 days ago" style relative time for the dashboard/results. */
export function timeAgo(iso: string): string {
  const then = new Date(iso).getTime();
  const seconds = Math.floor((Date.now() - then) / 1000);
  const units: [number, string][] = [
    [60, "second"],
    [60, "minute"],
    [24, "hour"],
    [7, "day"],
    [4.34524, "week"],
    [12, "month"],
    [Number.POSITIVE_INFINITY, "year"],
  ];
  let value = seconds;
  let unit = "second";
  for (const [size, name] of units) {
    if (Math.abs(value) < size) {
      unit = name;
      break;
    }
    value = value / size;
    unit = name;
  }
  const rounded = Math.floor(value);
  if (unit === "second" && rounded < 30) return "just now";
  return `${rounded} ${unit}${rounded === 1 ? "" : "s"} ago`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

/** Format an answer value for display in tables and response views. */
export function displayValue(value: unknown): string {
  if (value === null || value === undefined || value === "") return "—";
  if (Array.isArray(value)) return value.join(", ");
  if (typeof value === "boolean") return value ? "Yes" : "No";
  return String(value);
}
