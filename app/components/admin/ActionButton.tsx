"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import type { ActionResult } from "@/lib/actions/library";

type Props = {
  action: () => Promise<ActionResult>;
  children: React.ReactNode;
  pendingLabel?: string;
  confirm?: string;
  variant?: "primary" | "secondary" | "quiet";
  className?: string;
};

const styles = {
  primary: "bg-accent text-white hover:bg-accent-2",
  secondary: "border border-white/20 bg-white/5 text-fg hover:bg-white/10",
  quiet: "text-fg-2 hover:text-fg hover:underline",
};

/** Runs a server action and shows what happened underneath. */
export default function ActionButton({ action, children, pendingLabel, confirm, variant = "secondary", className = "" }: Props) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult>();

  return (
    <div className={className}>
      <button
        type="button"
        disabled={pending}
        onClick={() => {
          if (confirm && !window.confirm(confirm)) return;
          start(async () => {
            const r = await action().catch((e: unknown) => ({ error: e instanceof Error ? e.message : "Something went wrong." }));
            setResult(r);
            router.refresh();
          });
        }}
        className={`inline-flex items-center gap-2 rounded px-4 py-2 text-sm font-semibold transition disabled:opacity-60 ${styles[variant]}`}
      >
        {pending && <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-current border-t-transparent" />}
        {pending ? (pendingLabel ?? children) : children}
      </button>
      {result?.ok && !pending && <p className="mt-2 text-sm text-ok">{result.ok}</p>}
      {result?.error && !pending && <p role="alert" className="mt-2 text-sm text-accent-2">{result.error}</p>}
    </div>
  );
}
