"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { saveProgress } from "@/lib/actions/viewer";
import { formatClock, frameAt, type TitleCard } from "@/lib/media";
import {
  BackIcon,
  FullscreenIcon,
  NextIcon,
  PauseIcon,
  PlayIcon,
  SkipIcon,
  VolumeIcon,
} from "../ui/icons";
import VideoSurface from "./VideoSurface";
import Backdrop from "../ui/Backdrop";

type Props = {
  card: TitleCard;
  resumeAt: number;
  next: TitleCard | null;
};

const IDLE_MS = 3000;
const SAVE_EVERY = 10;
const UP_NEXT_WINDOW = 20; // seconds before the end
const AUTOPLAY_COUNTDOWN = 8;

export default function Player({ card, resumeAt, next }: Props) {
  const router = useRouter();
  const shell = useRef<HTMLDivElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const lastSaved = useRef(resumeAt);

  const [playing, setPlaying] = useState(false);
  const [waiting, setWaiting] = useState(true);
  const [time, setTime] = useState(resumeAt);
  const [duration, setDuration] = useState(card.durationSec);
  const [buffered, setBuffered] = useState(0);
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [idle, setIdle] = useState(false);
  const [flash, setFlash] = useState<{ kind: "play" | "pause" | "fwd" | "back"; n: number } | null>(null);
  const [error, setError] = useState(false);
  const [ended, setEnded] = useState(false);
  const [countdown, setCountdown] = useState(AUTOPLAY_COUNTDOWN);
  const [upNextDismissed, setUpNextDismissed] = useState(false);
  const [toast, setToast] = useState<string | null>(
    resumeAt > 0 ? `Resuming from ${formatClock(resumeAt)}` : null,
  );

  // ---- persistence ----
  const persist = useCallback(
    (beacon = false) => {
      const v = video.current;
      if (!v || !v.duration || !Number.isFinite(v.duration)) return;
      const payload = { titleId: card.id, positionSec: v.currentTime, durationSec: v.duration };
      lastSaved.current = v.currentTime;
      if (beacon) {
        navigator.sendBeacon("/api/progress", new Blob([JSON.stringify(payload)], { type: "application/json" }));
      } else {
        saveProgress(payload.titleId, payload.positionSec, payload.durationSec).catch(() => {});
      }
    },
    [card.id],
  );

  useEffect(() => {
    const onHide = () => persist(true);
    window.addEventListener("pagehide", onHide);
    return () => {
      window.removeEventListener("pagehide", onHide);
      persist(true);
    };
  }, [persist]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(t);
  }, [toast]);

  // ---- controls auto-hide ----
  const idleTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const wake = useCallback(() => {
    setIdle(false);
    clearTimeout(idleTimer.current);
    idleTimer.current = setTimeout(() => setIdle(true), IDLE_MS);
  }, []);
  useEffect(() => {
    idleTimer.current = setTimeout(() => setIdle(true), IDLE_MS);
    return () => clearTimeout(idleTimer.current);
  }, []);

  // ---- actions ----
  const toggle = useCallback(() => {
    const v = video.current;
    if (!v) return;
    if (v.paused) {
      v.play().catch(() => {});
      setFlash({ kind: "play", n: Date.now() });
    } else {
      v.pause();
      setFlash({ kind: "pause", n: Date.now() });
    }
  }, []);

  const skip = useCallback((delta: number) => {
    const v = video.current;
    if (!v) return;
    v.currentTime = Math.min(Math.max(v.currentTime + delta, 0), v.duration || Infinity);
    setFlash({ kind: delta > 0 ? "fwd" : "back", n: Date.now() });
  }, []);

  const setVol = useCallback((value: number) => {
    const v = video.current;
    if (!v) return;
    v.volume = Math.min(Math.max(value, 0), 1);
    v.muted = v.volume === 0;
  }, []);

  const toggleMute = useCallback(() => {
    const v = video.current;
    if (!v) return;
    v.muted = !v.muted;
    if (!v.muted && v.volume === 0) v.volume = 0.5;
  }, []);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen();
    else shell.current?.requestFullscreen().catch(() => {});
  }, []);

  useEffect(() => {
    const onFs = () => setFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const exit = useCallback(() => {
    persist();
    if (window.history.length > 1) router.back();
    else router.push("/browse");
  }, [persist, router]);

  // ---- keyboard ----
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const v = video.current;
      wake();
      switch (e.key) {
        case " ":
        case "k":
          e.preventDefault();
          toggle();
          break;
        case "ArrowRight":
        case "l":
          e.preventDefault();
          skip(10);
          break;
        case "ArrowLeft":
        case "j":
          e.preventDefault();
          skip(-10);
          break;
        case "ArrowUp":
          e.preventDefault();
          if (v) setVol(v.volume + 0.1);
          break;
        case "ArrowDown":
          e.preventDefault();
          if (v) setVol(v.volume - 0.1);
          break;
        case "m":
          toggleMute();
          break;
        case "f":
          toggleFullscreen();
          break;
        case "Escape":
          if (!document.fullscreenElement) exit();
          break;
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [toggle, skip, setVol, toggleMute, toggleFullscreen, exit, wake]);

  // ---- up next ----
  const remaining = duration - time;
  const showUpNext = Boolean(next) && !upNextDismissed && (ended || (duration > 60 && remaining <= UP_NEXT_WINDOW));

  useEffect(() => {
    if (!ended || !next || upNextDismissed) return;
    if (countdown <= 0) {
      router.replace(`/watch/${next.id}`);
      return;
    }
    const t = setTimeout(() => setCountdown((c) => c - 1), 1000);
    return () => clearTimeout(t);
  }, [ended, countdown, next, upNextDismissed, router]);

  const controlsHidden = idle && playing && !showUpNext;

  return (
    <div
      ref={shell}
      onMouseMove={wake}
      onTouchStart={wake}
      className={`fixed inset-0 bg-black select-none ${controlsHidden ? "cursor-none" : ""}`}
    >
      {card.src ? (
        <VideoSurface
          ref={video}
          src={card.src}
          startAt={resumeAt}
          autoPlay
          poster={card.backdrop || undefined}
          className="h-full w-full"
          onClick={toggle}
          onDoubleClick={toggleFullscreen}
          onPlay={() => {
            setPlaying(true);
            setEnded(false);
          }}
          onPause={() => {
            setPlaying(false);
            persist();
          }}
          onWaiting={() => setWaiting(true)}
          onPlaying={() => setWaiting(false)}
          onCanPlay={() => setWaiting(false)}
          onLoadedMetadata={(e) => setDuration(e.currentTarget.duration)}
          onDurationChange={(e) => Number.isFinite(e.currentTarget.duration) && setDuration(e.currentTarget.duration)}
          onTimeUpdate={(e) => {
            const t = e.currentTarget.currentTime;
            setTime(t);
            if (Math.abs(t - lastSaved.current) >= SAVE_EVERY) persist();
          }}
          onProgress={(e) => {
            const b = e.currentTarget.buffered;
            if (b.length) setBuffered(b.end(b.length - 1));
          }}
          onVolumeChange={(e) => {
            setVolume(e.currentTarget.volume);
            setMuted(e.currentTarget.muted);
          }}
          onEnded={() => {
            setEnded(true);
            setCountdown(AUTOPLAY_COUNTDOWN);
            persist();
          }}
          onError={() => setError(true)}
        />
      ) : (
        <div className="grid h-full place-items-center text-fg-2">This title has no video yet.</div>
      )}

      {/* Buffering spinner */}
      {waiting && !error && (
        <div className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="h-16 w-16 animate-spin rounded-full border-4 border-white/20 border-t-accent" />
        </div>
      )}

      {/* Centre feedback when toggling */}
      {flash && (
        <div key={flash.n} className="pointer-events-none absolute inset-0 grid place-items-center">
          <div className="grid h-24 w-24 animate-[fade-in_0.6s_ease-out_reverse_both] place-items-center rounded-full bg-black/50">
            {flash.kind === "play" && <PlayIcon className="ml-1 h-10 w-10" />}
            {flash.kind === "pause" && <PauseIcon className="h-10 w-10" />}
            {flash.kind === "fwd" && <SkipIcon className="h-12 w-12" />}
            {flash.kind === "back" && <SkipIcon back className="h-12 w-12" />}
          </div>
        </div>
      )}

      {/* Top bar */}
      <div
        data-titlebar
        className={`absolute inset-x-0 top-0 bg-gradient-to-b from-black/70 to-transparent p-4 transition-opacity duration-300 sm:p-6 ${
          controlsHidden ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <button type="button" onClick={exit} aria-label="Back to browse" className="rounded-full p-2 hover:bg-white/10">
          <BackIcon className="h-8 w-8" />
        </button>
      </div>

      {/* Bottom controls */}
      <div
        className={`absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent px-4 pt-20 pb-4 transition-opacity duration-300 sm:px-8 sm:pb-6 ${
          controlsHidden ? "pointer-events-none opacity-0" : "opacity-100"
        }`}
      >
        <Scrubber
          time={time}
          duration={duration}
          buffered={buffered}
          frameTemplate={card.frameTemplate}
          onSeek={(t) => {
            if (video.current) video.current.currentTime = t;
            setTime(t);
          }}
        />

        <div className="mt-3 flex items-center gap-2 sm:gap-5">
          <CtrlButton label={playing ? "Pause (k)" : "Play (k)"} onClick={toggle}>
            {playing ? <PauseIcon className="h-8 w-8 sm:h-9 sm:w-9" /> : <PlayIcon className="h-8 w-8 sm:h-9 sm:w-9" />}
          </CtrlButton>
          <CtrlButton label="Back 10 seconds (←)" onClick={() => skip(-10)}>
            <SkipIcon back className="h-8 w-8 sm:h-9 sm:w-9" />
          </CtrlButton>
          <CtrlButton label="Forward 10 seconds (→)" onClick={() => skip(10)}>
            <SkipIcon className="h-8 w-8 sm:h-9 sm:w-9" />
          </CtrlButton>
          <div className="group/vol flex items-center">
            <CtrlButton label={muted ? "Unmute (m)" : "Mute (m)"} onClick={toggleMute}>
              <VolumeIcon muted={muted || volume === 0} level={volume} className="h-8 w-8 sm:h-9 sm:w-9" />
            </CtrlButton>
            <input
              type="range"
              min={0}
              max={1}
              step={0.01}
              value={muted ? 0 : volume}
              onChange={(e) => setVol(Number(e.target.value))}
              aria-label="Volume"
              style={{ ["--fill" as string]: `${(muted ? 0 : volume) * 100}%` }}
              className="slim ml-1 hidden w-0 opacity-0 transition-all duration-300 group-hover/vol:w-24 group-hover/vol:opacity-100 focus:w-24 focus:opacity-100 sm:block"
            />
          </div>

          <p className="mx-auto hidden min-w-0 truncate px-4 text-center text-base font-semibold sm:block md:text-lg">
            {card.name}
          </p>

          <span className="ml-auto text-sm text-fg-2 tabular-nums sm:ml-0">
            -{formatClock(Math.max(remaining, 0))}
          </span>
          {next && (
            <CtrlButton label={`Next: ${next.name}`} onClick={() => router.replace(`/watch/${next.id}`)}>
              <NextIcon className="h-8 w-8 sm:h-9 sm:w-9" />
            </CtrlButton>
          )}
          <CtrlButton label={fullscreen ? "Exit full screen (f)" : "Full screen (f)"} onClick={toggleFullscreen}>
            <FullscreenIcon exit={fullscreen} className="h-8 w-8 sm:h-9 sm:w-9" />
          </CtrlButton>
        </div>
      </div>

      {toast && (
        <div className="absolute top-6 left-1/2 -translate-x-1/2 animate-fade-in rounded bg-black/75 px-4 py-2 text-sm text-fg">
          {toast}
        </div>
      )}

      {showUpNext && next && (
        <UpNext
          next={next}
          countdown={ended ? countdown : null}
          onPlay={() => router.replace(`/watch/${next.id}`)}
          onDismiss={() => setUpNextDismissed(true)}
        />
      )}

      {error && (
        <div className="absolute inset-0 grid place-items-center bg-black/85 p-6 text-center">
          <div>
            <p className="font-display text-3xl font-bold">Something went wrong</p>
            <p className="mt-2 text-fg-2">We couldn&apos;t play this title. Check your connection and try again.</p>
            <div className="mt-6 flex justify-center gap-3">
              <button type="button" onClick={() => location.reload()} className="rounded bg-white px-6 py-2 font-bold text-black">
                Try again
              </button>
              <button type="button" onClick={exit} className="rounded bg-white/20 px-6 py-2 font-bold">
                Back
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function CtrlButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className="grid shrink-0 place-items-center rounded-full p-1 text-white transition hover:scale-110"
    >
      {children}
    </button>
  );
}

function Scrubber({
  time,
  duration,
  buffered,
  frameTemplate,
  onSeek,
}: {
  time: number;
  duration: number;
  buffered: number;
  frameTemplate: string | null;
  onSeek: (t: number) => void;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const [hover, setHover] = useState<number | null>(null);
  const [dragging, setDragging] = useState(false);

  const ratioAt = (clientX: number) => {
    const r = bar.current!.getBoundingClientRect();
    return Math.min(Math.max((clientX - r.left) / r.width, 0), 1);
  };

  useEffect(() => {
    if (!dragging) return;
    const move = (e: PointerEvent) => {
      const ratio = ratioAt(e.clientX);
      setHover(ratio);
      onSeek(ratio * duration);
    };
    const up = () => setDragging(false);
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up);
    return () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", up);
    };
  }, [dragging, duration, onSeek]);

  const pct = (n: number) => `${duration ? Math.min((n / duration) * 100, 100) : 0}%`;
  const hoverTime = hover !== null ? hover * duration : null;

  return (
    <div
      ref={bar}
      role="slider"
      tabIndex={0}
      aria-label="Seek"
      aria-valuemin={0}
      aria-valuemax={Math.round(duration)}
      aria-valuenow={Math.round(time)}
      aria-valuetext={`${formatClock(time)} of ${formatClock(duration)}`}
      onPointerDown={(e) => {
        setDragging(true);
        onSeek(ratioAt(e.clientX) * duration);
      }}
      onPointerMove={(e) => setHover(ratioAt(e.clientX))}
      onPointerLeave={() => !dragging && setHover(null)}
      className="group/seek relative flex h-5 cursor-pointer items-center"
    >
      <div className="relative h-1 w-full bg-white/25 transition-[height] group-hover/seek:h-1.5">
        <div className="absolute inset-y-0 left-0 bg-white/35" style={{ width: pct(buffered) }} />
        {hover !== null && <div className="absolute inset-y-0 left-0 bg-white/30" style={{ width: `${hover * 100}%` }} />}
        <div className="absolute inset-y-0 left-0 bg-accent" style={{ width: pct(time) }} />
      </div>
      <div
        className="absolute h-4 w-4 -translate-x-1/2 scale-0 rounded-full bg-accent transition-transform group-hover/seek:scale-100"
        style={{ left: pct(time) }}
      />
      {hoverTime !== null && (
        <div
          className="pointer-events-none absolute bottom-6 -translate-x-1/2"
          style={{ left: `clamp(80px, ${hover! * 100}%, calc(100% - 80px))` }}
        >
          {frameTemplate && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={frameAt(frameTemplate, hoverTime)}
              alt=""
              className="mb-1 aspect-video w-40 rounded border-2 border-white/80 bg-black object-cover"
            />
          )}
          <p className="text-center text-sm font-semibold tabular-nums drop-shadow">{formatClock(hoverTime)}</p>
        </div>
      )}
    </div>
  );
}

function UpNext({
  next,
  countdown,
  onPlay,
  onDismiss,
}: {
  next: TitleCard;
  countdown: number | null;
  onPlay: () => void;
  onDismiss: () => void;
}) {
  return (
    <div className="absolute right-4 bottom-32 w-[min(92vw,380px)] animate-rise overflow-hidden rounded-md bg-bg-2/95 shadow-2xl backdrop-blur sm:right-8">
      <div className="relative aspect-video">
        <Backdrop src={next.backdrop} seed={next.name} className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-bg-2 to-transparent" />
        <p className="absolute bottom-2 left-4 text-xs font-semibold tracking-[0.2em] text-fg-2 uppercase">Up next</p>
      </div>
      <div className="p-4">
        <p className="font-display text-xl font-bold">{next.name}</p>
        <p className="mt-1 line-clamp-2 text-sm text-fg-2">{next.logline}</p>
        <div className="mt-4 flex gap-2">
          <button type="button" onClick={onPlay} className="flex flex-1 items-center justify-center gap-2 rounded bg-white py-2 font-bold text-black hover:bg-white/85">
            <PlayIcon className="h-5 w-5" />
            {countdown !== null ? `Playing in ${countdown}` : "Play now"}
          </button>
          <button type="button" onClick={onDismiss} className="rounded bg-white/15 px-4 py-2 font-semibold hover:bg-white/25">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}
