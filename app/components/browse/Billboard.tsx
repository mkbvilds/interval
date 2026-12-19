"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { TitleCard } from "@/lib/media";
import VideoSurface from "../player/VideoSurface";
import { InfoIcon, PlayIcon, ReplayIcon, VolumeIcon } from "../ui/icons";
import { useViewer } from "./ViewerProvider";
import Backdrop from "../ui/Backdrop";

const PREVIEW_DELAY = 2200;
const PREVIEW_LENGTH = 45; // seconds of preview before returning to the still
const LOAD_TIMEOUT = 10_000;

export default function Billboard({ card }: { card: TitleCard }) {
  const { openDetails, detailsId, previewMuted, setPreviewMuted } = useViewer();
  const root = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  // still → loading (video buffering, poster still shown) → playing → ended.
  // If the preview can't start in time we quietly stay on the poster.
  const [phase, setPhase] = useState<"still" | "loading" | "playing" | "ended">("still");
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (!card.src) return;
    const t = setTimeout(() => setPhase((p) => (p === "still" ? "loading" : p)), PREVIEW_DELAY);
    return () => clearTimeout(t);
  }, [card.src]);

  useEffect(() => {
    if (phase !== "loading") return;
    const t = setTimeout(() => setPhase("still"), LOAD_TIMEOUT);
    return () => clearTimeout(t);
  }, [phase]);

  // Pause when scrolled away, when the details modal is open or the tab is hidden.
  useEffect(() => {
    const el = root.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setVisible(e.intersectionRatio > 0.4), {
      threshold: [0, 0.4, 1],
    });
    io.observe(el);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const v = video.current;
    if (!v || (phase !== "playing" && phase !== "loading")) return;
    const shouldPlay = visible && !detailsId && document.visibilityState === "visible";
    if (shouldPlay) v.play().catch(() => {});
    else v.pause();
  }, [visible, detailsId, phase]);

  const showVideo = phase === "playing";

  return (
    <section ref={root} className="relative h-[56.25vw] max-h-[92vh] min-h-[520px] w-full overflow-hidden bg-black">
      <Backdrop
        src={card.backdrop}
        seed={card.name}
        fetchPriority="high"
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
          showVideo ? "opacity-0" : "opacity-100"
        }`}
      />
      {(phase === "loading" || phase === "playing") && card.src && (
        <VideoSurface
          ref={video}
          src={card.src}
          startAt={card.previewAtSec}
          autoPlay
          muted={previewMuted}
          onTimeUpdate={(e) => {
            if (e.currentTarget.currentTime > card.previewAtSec + PREVIEW_LENGTH) setPhase("ended");
          }}
          onPlaying={() => setPhase((p) => (p === "loading" ? "playing" : p))}
          onEnded={() => setPhase("ended")}
          onError={() => setPhase("still")}
          className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${
            showVideo ? "opacity-100" : "opacity-0"
          }`}
        />
      )}

      {/* Legibility scrims */}
      <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/25 to-transparent" />
      <div className="absolute inset-x-0 bottom-0 h-[38%] bg-gradient-to-t from-bg via-bg/60 to-transparent" />

      <div className="absolute bottom-[22%] left-(--gutter) w-[min(92vw,40rem)] sm:bottom-[30%]">
        <p className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-[0.2em] text-fg-2 uppercase">
          <span className="h-4 w-1 bg-accent" aria-hidden />
          Interval Pick
        </p>
        <h1
          className={`font-display leading-[0.88] font-extrabold tracking-[-0.045em] drop-shadow-[0_4px_24px_rgba(0,0,0,0.5)] transition-all duration-1000 ${
            showVideo ? "text-[clamp(2.5rem,6vw,5.25rem)]" : "text-[clamp(3rem,8vw,7.5rem)]"
          }`}
        >
          {card.name}
        </h1>
        <p
          className={`max-w-xl overflow-hidden text-base leading-snug text-fg drop-shadow transition-all duration-700 sm:text-xl ${
            showVideo ? "mt-0 max-h-0 opacity-0" : "mt-4 max-h-40 opacity-100"
          }`}
        >
          {card.synopsis}
        </p>
        <div className="mt-6 flex gap-3">
          <Link
            href={`/watch/${card.id}`}
            className="inline-flex items-center gap-2.5 rounded bg-white px-6 py-2.5 text-base font-bold text-black transition hover:bg-white/80 sm:px-8 sm:text-lg"
          >
            <PlayIcon className="h-6 w-6" />
            Play
          </Link>
          <button
            type="button"
            onClick={() => openDetails(card.id)}
            className="inline-flex items-center gap-2.5 rounded bg-white/25 px-5 py-2.5 text-base font-bold text-white backdrop-blur-sm transition hover:bg-white/15 sm:px-7 sm:text-lg"
          >
            <InfoIcon className="h-6 w-6" />
            More Info
          </button>
        </div>
      </div>

      <div className="absolute right-0 bottom-[30%] hidden items-center gap-3 sm:flex">
        {(phase === "playing" || phase === "ended") && (
          <button
            type="button"
            onClick={() => (phase === "ended" ? setPhase("playing") : setPreviewMuted(!previewMuted))}
            aria-label={phase === "ended" ? "Replay preview" : previewMuted ? "Unmute" : "Mute"}
            className="grid h-10 w-10 place-items-center rounded-full border border-white/60 text-white transition hover:bg-white/10"
          >
            {phase === "ended" ? <ReplayIcon className="h-5 w-5" /> : <VolumeIcon muted={previewMuted} className="h-5 w-5" />}
          </button>
        )}
        {card.maturity && (
          <div aria-label={`Rated ${card.maturity}`} className="border-l-[3px] border-white/80 bg-black/40 py-1.5 pr-14 pl-3 text-lg text-fg">
            {card.maturity}
          </div>
        )}
      </div>
    </section>
  );
}
