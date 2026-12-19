"use client";

import { useActionState, useState, useSyncExternalStore, useTransition } from "react";
import { useRouter } from "next/navigation";
import { addFolderFromForm, addFolders, removeFolder, rescan, type ActionResult } from "@/lib/actions/library";

declare global {
  interface Window {
    /** Provided by the Mac app (desktop/preload.cjs). */
    intervalDesktop?: { pickFolders(): Promise<string[]> };
  }
}

const noop = () => () => {};
const useIsDesktop = () =>
  useSyncExternalStore(noop, () => Boolean(window.intervalDesktop), () => false);

export default function FolderManager({ folders }: { folders: string[] }) {
  const router = useRouter();
  const desktop = useIsDesktop();
  const [typed, typedAction, typing] = useActionState(addFolderFromForm, undefined);
  const [result, setResult] = useState<ActionResult>();
  const [pending, start] = useTransition();

  const run = (fn: () => Promise<ActionResult>) =>
    start(async () => {
      setResult(await fn());
      router.refresh();
    });

  const shown = pending ? undefined : (result ?? typed);

  return (
    <div>
      {folders.length > 0 && (
        <ul className="mb-4 divide-y divide-line rounded-lg border border-line">
          {folders.map((f) => (
            <li key={f} className="flex items-center gap-3 px-4 py-3">
              <span className="min-w-0 flex-1 truncate font-mono text-xs text-fg-2" title={f}>{f}</span>
              <button
                type="button"
                disabled={pending}
                onClick={() => confirm(`Stop watching ${f}? Its films are hidden, not deleted.`) && run(() => removeFolder(f))}
                className="text-xs text-muted hover:text-accent-2"
              >
                Remove
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {desktop && (
          <button
            type="button"
            disabled={pending}
            onClick={() =>
              run(async () => {
                const picked = await window.intervalDesktop!.pickFolders();
                return picked.length ? addFolders(picked) : undefined;
              })
            }
            className="h-10 rounded bg-accent px-5 text-sm font-semibold text-white hover:bg-accent-2 disabled:opacity-60"
          >
            {pending ? "Scanning…" : "Choose folders…"}
          </button>
        )}
        {folders.length > 0 && (
          <button
            type="button"
            disabled={pending}
            onClick={() => run(rescan)}
            className="h-10 rounded border border-white/20 px-4 text-sm font-semibold hover:bg-white/10 disabled:opacity-60"
          >
            Scan now
          </button>
        )}
      </div>

      <form action={typedAction} className={`flex flex-wrap gap-2 ${desktop || folders.length > 0 ? "mt-3" : ""}`}>
        <input
          name="folder"
          placeholder={desktop ? "…or type a path, e.g. /Volumes/Films" : "Folder path, e.g. /Users/you/Movies"}
          className="h-10 min-w-64 flex-1 rounded border border-white/15 bg-bg px-3 font-mono text-xs focus:border-white/60 focus:outline-none"
        />
        <button disabled={typing} className="h-10 rounded bg-white/10 px-4 text-sm font-semibold hover:bg-white/15 disabled:opacity-60">
          {typing ? "Scanning…" : "Add folder"}
        </button>
      </form>

      {shown?.ok && <p className="mt-3 text-sm text-ok">{shown.ok}</p>}
      {shown?.error && <p role="alert" className="mt-3 text-sm text-accent-2">{shown.error}</p>}
    </div>
  );
}
