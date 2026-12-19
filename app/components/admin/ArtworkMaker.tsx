"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";

export type ArtworkJob = { id: string; name: string; src: string };
type State = "waiting" | "working" | "done" | "failed";

/**
 * Makes artwork for films that have none by pulling a good-looking frame out
 * of the film itself, right here in the app. Runs one film at a time.
 */
export default function ArtworkMaker({ jobs }: { jobs: ArtworkJob[] }) {
  const router = useRouter();
  const [status, setStatus] = useState<Record<string, State>>({});
  const [running, setRunning] = useState(false);
  const started = useRef(false);

  async function run() {
    if (started.current) return;
    started.current = true;
    setRunning(true);
    for (const job of jobs) {
      setStatus((s) => ({ ...s, [job.id]: "working" }));
      const ok = await capture(job).catch(() => false);
      setStatus((s) => ({ ...s, [job.id]: ok ? "done" : "failed" }));
    }
    setRunning(false);
    router.refresh();
  }

  // Start by itself: there's nothing to decide.
  useEffect(() => {
    const t = setTimeout(run, 600);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const done = Object.values(status).filter((s) => s === "done").length;
  const failed = jobs.filter((j) => status[j.id] === "failed");

  return (
    <section className="rounded-xl border border-line bg-bg-2 p-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex-1">
          <h2 className="font-semibold">Making artwork</h2>
          <p className="text-sm text-muted">
            {running
              ? `Picking a still from each film: ${done} of ${jobs.length} done`
              : failed.length
                ? `${done} made. ${failed.length} couldn't be opened (see below).`
                : `${done} of ${jobs.length} done`}
          </p>
        </div>
        {!running && failed.length > 0 && (
          <button
            type="button"
            onClick={() => {
              started.current = false;
              run();
            }}
            className="rounded border border-white/20 px-3 py-1.5 text-sm font-semibold hover:bg-white/10"
          >
            Try again
          </button>
        )}
      </div>
      <div className="mt-3 h-1 overflow-hidden rounded-full bg-white/10">
        <div className="h-full bg-accent transition-all" style={{ width: `${((done + failed.length) / jobs.length) * 100}%` }} />
      </div>
      {failed.length > 0 && !running && (
        <ul className="mt-3 space-y-1 text-sm text-fg-2">
          {failed.map((j) => (
            <li key={j.id}>
              <span className="text-accent-2">{j.name}</span>: the video format may not play in Interval (common with
              some .mkv files). Converting it to MP4 fixes this.
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function once(el: HTMLMediaElement, event: string, ms: number) {
  return new Promise<void>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error("timeout")), ms);
    el.addEventListener(event, () => (clearTimeout(t), resolve()), { once: true });
    el.addEventListener("error", () => (clearTimeout(t), reject(new Error("error"))), { once: true });
  });
}

async function capture(job: ArtworkJob): Promise<boolean> {
  const v = document.createElement("video");
  v.muted = true;
  v.preload = "auto";
  v.crossOrigin = "anonymous";
  v.src = job.src;
  try {
    await once(v, "loadeddata", 45_000);
    const duration = Number.isFinite(v.duration) ? v.duration : 0;
    if (!v.videoWidth) return false;

    const w = Math.min(1280, v.videoWidth);
    const h = Math.round((w / v.videoWidth) * v.videoHeight);
    const canvas = Object.assign(document.createElement("canvas"), { width: w, height: h });
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;

    // Try a few points in the film and keep the first lively one.
    const points = duration ? [0.12, 0.22, 0.33, 0.45, 0.6].map((f) => f * duration) : [0];
    let best: { at: number; score: number } | null = null;
    let chosenAt = points[0];
    for (const at of points) {
      if (at > 0) {
        v.currentTime = at;
        await once(v, "seeked", 30_000);
      }
      ctx.drawImage(v, 0, 0, w, h);
      const s = liveliness(ctx, w, h);
      if (!best || s > best.score) best = { at, score: s };
      if (s > 0.35) {
        chosenAt = at;
        break;
      }
    }
    if (best && chosenAt !== best.at) {
      chosenAt = best.at;
      v.currentTime = chosenAt;
      if (chosenAt > 0) await once(v, "seeked", 30_000);
      ctx.drawImage(v, 0, 0, w, h);
    }

    const blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", 0.86));
    if (!blob) return false;
    const res = await fetch(
      `/api/artwork/${job.id}?duration=${Math.round(duration)}&at=${Math.round(chosenAt)}`,
      { method: "POST", body: blob, headers: { "Content-Type": "image/jpeg" } },
    );
    return res.ok;
  } finally {
    v.removeAttribute("src");
    v.load();
  }
}

/** 0–1: how bright and varied a frame is (rejects black frames and title cards). */
function liveliness(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const data = ctx.getImageData(0, 0, w, h).data;
  let sum = 0;
  let sumSq = 0;
  let n = 0;
  const step = 4 * 97; // sample roughly one pixel in a hundred
  for (let i = 0; i < data.length; i += step) {
    const y = 0.2126 * data[i] + 0.7152 * data[i + 1] + 0.0722 * data[i + 2];
    sum += y;
    sumSq += y * y;
    n++;
  }
  const mean = sum / n;
  const sd = Math.sqrt(Math.max(0, sumSq / n - mean * mean));
  return Math.min(1, mean / 110) * 0.5 + Math.min(1, sd / 60) * 0.5;
}
