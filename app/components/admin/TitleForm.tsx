"use client";

import { useActionState } from "react";
import { deleteTitle, saveTitle } from "@/lib/actions/admin";
import type { Title } from "@/lib/db/schema";

type Props = { initial?: Title; saved?: boolean };

export default function TitleForm({ initial, saved }: Props) {
  const [state, action, pending] = useActionState(saveTitle, undefined);
  const t = initial;

  return (
    <form action={action} className="space-y-8">
      {t && <input type="hidden" name="originalId" value={t.id} />}

      {saved && !state?.error && (
        <p className="rounded-lg border border-ok/40 bg-ok/10 px-4 py-3 text-sm text-ok">Saved.</p>
      )}
      {state?.error && (
        <p role="alert" className="rounded-lg border border-accent/50 bg-accent/10 px-4 py-3 text-sm text-accent-2">{state.error}</p>
      )}

      <Group title="Basics">
        <Field label="Title" name="name" defaultValue={t?.name} required />
        <Field label="URL slug" name="id" defaultValue={t?.id} required readOnly={Boolean(t)} hint={t ? "Fixed once created" : "Lowercase, dashes, e.g. night-bus"} pattern="[a-z0-9-]+" />
        <Field label="Year" name="year" type="number" defaultValue={t?.year ?? new Date().getFullYear()} required />
        <Field label="Age rating" name="maturity" defaultValue={t?.maturity ?? ""} list="ratings" hint="As on the box: PG, 12, R, TV-MA… Kids profiles show U, G, PG, TV-Y, TV-Y7, TV-G and TV-PG." />
        <datalist id="ratings">
          {["U", "G", "PG", "12", "12A", "PG-13", "15", "R", "18", "NC-17", "TV-Y", "TV-Y7", "TV-G", "TV-PG", "TV-14", "TV-MA"].map((r) => <option key={r} value={r} />)}
        </datalist>
        <Field label="Length (seconds)" name="durationSec" type="number" defaultValue={t?.durationSec ?? 0} hint="Filled in automatically when the film is first opened" />
        <Select label="Status" name="status" defaultValue={t?.status ?? "ready"} options={t?.status === "missing" ? ["ready", "draft", "missing"] : ["ready", "draft"]} labels={{ draft: "Hidden", ready: "Showing", missing: "File missing" }} />
      </Group>

      <Group title="Story">
        <Field label="Tagline" name="logline" defaultValue={t?.logline} wide hint="One line, shown on cards. Max 140 characters." />
        <Area label="Synopsis" name="synopsis" defaultValue={t?.synopsis} />
        <Field label="Genres" name="genres" defaultValue={t?.genres.join(", ")} wide hint="Comma separated" />
        <Field label="Directors" name="directors" defaultValue={t?.directors.join(", ")} hint="Comma separated" />
        <Field label="Cast" name="cast" defaultValue={t?.cast.join(", ")} hint="Comma separated" />
        <Field label="Credit / licence" name="credit" defaultValue={t?.credit} wide />
      </Group>

      <Group title="Media">
        <Field label="Backdrop image URL" name="backdropUrl" defaultValue={t?.backdropUrl} wide hint="Wide 16:9 still. Leave empty and Interval makes one from the film." />
        {t?.source === "local" ? (
          <input type="hidden" name="videoUrl" value="" />
        ) : (
          <Field label="Video URL" name="videoUrl" defaultValue={t?.videoUrl ?? ""} wide required hint="A direct link to an .mp4, .webm or .m3u8 (HLS) stream you're allowed to watch, e.g. from your own Jellyfin or Plex server." />
        )}
        <Field label="Seek preview template" name="frameUrlTemplate" defaultValue={t?.frameUrlTemplate ?? ""} wide hint="Optional image URL with {t} for seconds." />
        <Field label="Preview starts at (seconds)" name="previewAtSec" type="number" defaultValue={t?.previewAtSec ?? 30} />
      </Group>

      <Group title="Promotion">
        <label className="flex items-center gap-3 text-sm">
          <input type="checkbox" name="featured" defaultChecked={t?.featured} className="h-4 w-4 accent-[var(--color-accent)]" />
          Feature on the home billboard
        </label>
        <Field label="Top 10 boost" name="boost" type="number" step="0.5" defaultValue={t?.boost ?? 0} hint="Higher ranks earlier in your Top 10" />
      </Group>

      <div className="flex flex-wrap items-center gap-3 border-t border-line pt-6">
        <button disabled={pending} className="rounded bg-accent px-6 py-2.5 font-semibold text-white hover:bg-accent-2 disabled:opacity-60">
          {pending ? "Saving…" : t ? "Save changes" : "Add film"}
        </button>
        {t && (
          <button
            type="submit"
            formAction={deleteTitle.bind(null, t.id)}
            formNoValidate
            onClick={(e) => !confirm(`Remove "${t.name}" from Interval? ${t.source === "local" ? "The file on your Mac is not deleted." : ""}`) && e.preventDefault()}
            className="ml-auto rounded border border-white/20 px-5 py-2.5 text-sm font-semibold text-fg-2 hover:border-accent hover:text-accent-2"
          >
            Remove from library
          </button>
        )}
      </div>
    </form>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <fieldset className="rounded-xl border border-line bg-bg-2 p-5 sm:p-6">
      <legend className="px-2 text-xs font-semibold tracking-[0.18em] text-muted uppercase">{title}</legend>
      <div className="grid gap-4 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

const input = "mt-1.5 w-full rounded border border-white/15 bg-bg px-3 py-2 text-sm text-fg focus:border-white/60 focus:outline-none";

function Field({ label, hint, wide, ...rest }: React.InputHTMLAttributes<HTMLInputElement> & { label: string; hint?: string; wide?: boolean }) {
  return (
    <label className={`block text-sm ${wide ? "sm:col-span-2" : ""}`}>
      <span className="font-medium text-fg-2">{label}</span>
      <input {...rest} className={input} />
      {hint && <span className="mt-1 block text-xs text-muted">{hint}</span>}
    </label>
  );
}

function Area({ label, ...rest }: React.TextareaHTMLAttributes<HTMLTextAreaElement> & { label: string }) {
  return (
    <label className="block text-sm sm:col-span-2">
      <span className="font-medium text-fg-2">{label}</span>
      <textarea rows={4} {...rest} className={input} />
    </label>
  );
}

function Select({ label, options, labels, ...rest }: React.SelectHTMLAttributes<HTMLSelectElement> & { label: string; options: string[]; labels?: Record<string, string> }) {
  return (
    <label className="block text-sm">
      <span className="font-medium text-fg-2">{label}</span>
      <select {...rest} className={input}>
        {options.map((o) => (
          <option key={o} value={o}>{labels?.[o] ?? o}</option>
        ))}
      </select>
    </label>
  );
}
