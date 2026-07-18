"use client";

import { ThemeProvider } from "next-themes";
import { Toaster } from "sonner";

/** App-wide client providers: dark-mode theme + global toast host. */
export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false}>
      {children}
      <Toaster
        position="bottom-right"
        toastOptions={{
          className:
            "!rounded-lg !border !border-neutral-200 dark:!border-neutral-800",
        }}
      />
    </ThemeProvider>
  );
}
