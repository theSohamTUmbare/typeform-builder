import Link from "next/link";

/** Wordmark used in the app header. */
export function Logo() {
  return (
    <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
      <span className="flex h-7 w-7 items-center justify-center rounded-md bg-neutral-900 text-white dark:bg-white dark:text-neutral-900">
        T
      </span>
      <span className="text-lg">Typeform</span>
    </Link>
  );
}
