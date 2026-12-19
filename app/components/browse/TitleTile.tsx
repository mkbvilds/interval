"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatRuntime, type TitleCard } from "@/lib/media";
import VideoSurface from "../player/VideoSurface";
import { CheckIcon, ChevronDown, PlayIcon, PlusIcon, VolumeIcon } from "../ui/icons";
import MaturityBadge from "../ui/MaturityBadge";
import { useViewer } from "./ViewerProvider";
import Backdrop from "../ui/Backdrop";

type Props = {
  card: TitleCard;
  /** 0–1: shows a progress bar; clicking resumes playback */
  progress?: number;
  /** 1-based rank for the Top 10 row */
  rank?: number;
};

// Only one hover preview is open at a time across the page.
let closeOpenPreview: (() => void) | null = null;

const OPEN_DELAY = 450;

export default function TitleTile({ card, progress, rank }: Props) {
  const { openDetails } = useViewer();
  const router = useRouter();
  const tile = useRef<HTMLDivElement>(null);
  const openTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const closeTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [rect, setRect] = useState<DOMRect | null>(null);

  const canHover = () => window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  function scheduleOpen() {
    if (!canHover()) return;
    clearTimeout(closeTimer.current);
    openTimer.current = setTimeout(() => {
      if (!tile.current) return;
      closeOpenPreview?.();
      closeOpenPreview = () => setRect(null);
      setRect(tile.current.getBoundingClientRect());
    }, OPEN_DELAY);
  }

  function scheduleClose() {
    clearTimeout(openTimer.current);
    closeTimer.current = setTimeout(() => setRect(null), 120);
  }

  useEffect(() => {
    if (!rect) return;
    const close = () => setRect(null);
    window.addEventListener("scroll", close, { passive: true });
    return () => window.removeEventListener("scroll", close);
  }, [rect]);

  useEffect(() => () => {
    clearTimeout(openTimer.current);
    clearTimeout(closeTimer.current);
  }, []);

  function activate() {
    setRect(null);
    if (progress !== undefined) router.push(`/watch/${card.id}`);
    else openDetails(card.id);
  }

  return (
    <div
      ref={tile}
      onMouseEnter={scheduleOpen}
      onMouseLeave={scheduleClose}
      className="relative"
    >
      <button
        type="button"
        onClick={activate}
        aria-label={progress !== undefined ? `Resume ${card.name}` : `${card.name}: more info`}
        className="group block w-full text-left"
      >
        {rank ? <RankArt card={card} rank={rank} /> : <Still card={card} progress={progress} />}
      </button>

      {rect &&
        createPortal(
          <HoverPreview
            card={card}
            anchor={rect}
            progress={progress}
            onEnter={() => clearTimeout(closeTimer.current)}
            onLeave={scheduleClose}
            onMore={() => {
              setRect(null);
              openDetails(card.id);
            }}
          />,
          document.body,
        )}
    </div>
  );
}

function Still({ card, progress }: { card: TitleCard; progress?: number }) {
  return (
    <div className="relative aspect-video overflow-hidden rounded-[4px] bg-bg-3">
      <Backdrop src={card.backdrop} seed={card.name} loading="lazy" className="h-full w-full object-cover" />
      <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent" />
      <p className="absolute right-2.5 bottom-2 left-2.5 line-clamp-2 font-display text-[15px] leading-tight font-bold tracking-tight drop-shadow sm:text-base">
        {card.name}
      </p>
      {progress !== undefined && (
        <div className="absolute inset-x-2.5 bottom-0 mb-1.5 h-[3px] bg-white/25">
          <div className="h-full bg-accent" style={{ width: `${Math.max(progress * 100, 4)}%` }} />
        </div>
      )}
    </div>
  );
}

function RankArt({ card, rank }: { card: TitleCard; rank: number }) {
  return (
    <div className="relative flex aspect-[16/10] items-stretch">
      <svg viewBox="0 0 100 140" className="h-full w-[52%] shrink-0" aria-hidden>
        <text
          x={rank === 10 ? "100" : "104"}
          y="128"
          textAnchor="end"
          fontSize="150"
          fontWeight="800"
          letterSpacing={rank === 10 ? "-18" : "0"}
          fill="#09090a"
          stroke="#6b6b70"
          strokeWidth="3"
          fontFamily="var(--font-bricolage)"
        >
          {rank}
        </text>
      </svg>
      <div className="relative -ml-[6%] w-[54%] overflow-hidden rounded-[4px] bg-bg-3">
        <Backdrop src={card.backdrop} seed={card.name} loading="lazy" className="h-full w-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent" />
        <p className="absolute right-2 bottom-2 left-2 line-clamp-3 font-display text-sm leading-tight font-bold">
          {card.name}
        </p>
      </div>
    </div>
  );
}

function HoverPreview({
  card,
  anchor,
  progress,
  onEnter,
  onLeave,
  onMore,
}: {
  card: TitleCard;
  anchor: DOMRect;
  progress?: number;
  onEnter: () => void;
  onLeave: () => void;
  onMore: () => void;
}) {
  const { inList, toggleList, previewMuted, setPreviewMuted } = useViewer();
  const [playing, setPlaying] = useState(false);
  const [videoReady, setVideoReady] = useState(false);

  useEffect(() => {
    const t = setTimeout(() => setPlaying(true), 700);
    return () => clearTimeout(t);
  }, []);

  // 1.5x the tile, centred on it, kept inside the viewport.
  const width = Math.max(anchor.width * 1.5, 300);
  const margin = 12;
  const idealLeft = anchor.left + anchor.width / 2 - width / 2;
  const left = Math.min(Math.max(idealLeft, margin), window.innerWidth - width - margin);
  const imageH = (width * 9) / 16;
  const top = anchor.top + window.scrollY + anchor.height / 2 - imageH / 2 - 24;
  const origin = left === margin ? "left" : left !== idealLeft ? "right" : "center";
  const listed = inList(card.id);

  return (
    <div
      onMouseEnter={onEnter}
      onMouseLeave={onLeave}
      style={{ left, top, width, transformOrigin: `${origin} center` }}
      className="absolute z-50 animate-pop overflow-hidden rounded-md bg-bg-3 shadow-[0_12px_40px_rgba(0,0,0,0.8)]"
    >
      <button type="button" onClick={onMore} className="relative block aspect-video w-full bg-black" aria-label={`${card.name}: more info`}>
        <Backdrop src={card.backdrop} seed={card.name} className="absolute inset-0 h-full w-full object-cover" />
        {playing && card.src && (
          <VideoSurface
            src={card.src}
            startAt={card.previewAtSec}
            autoPlay
            muted={previewMuted}
            loop
            onPlaying={() => setVideoReady(true)}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-700 ${
              videoReady ? "opacity-100" : "opacity-0"
            }`}
          />
        )}
        <div className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-bg-3 to-transparent" />
        <p className="absolute bottom-2 left-4 font-display text-xl font-bold tracking-tight">{card.name}</p>
      </button>
      {videoReady && (
        <button
          type="button"
          aria-label={previewMuted ? "Unmute preview" : "Mute preview"}
          onClick={() => setPreviewMuted(!previewMuted)}
          className="absolute right-3 grid h-8 w-8 place-items-center rounded-full border border-white/50 bg-black/40 hover:border-white"
          style={{ top: imageH - 44 }}
        >
          <VolumeIcon muted={previewMuted} className="h-4 w-4" />
        </button>
      )}

      <div className="space-y-3 px-4 pt-3 pb-4">
        <div className="flex items-center gap-2">
          <Link
            href={`/watch/${card.id}`}
            aria-label={`Play ${card.name}`}
            className="grid h-9 w-9 place-items-center rounded-full bg-white text-black hover:bg-white/85"
          >
            <PlayIcon className="ml-0.5 h-4 w-4" />
          </Link>
          <button
            type="button"
            aria-label={listed ? "Remove from My List" : "Add to My List"}
            title={listed ? "Remove from My List" : "Add to My List"}
            onClick={() => toggleList(card.id)}
            className="grid h-9 w-9 place-items-center rounded-full border-2 border-white/45 bg-black/30 hover:border-white"
          >
            {listed ? <CheckIcon className="h-4 w-4" /> : <PlusIcon className="h-4 w-4" />}
          </button>
          <button
            type="button"
            aria-label="More info"
            title="More info"
            onClick={onMore}
            className="ml-auto grid h-9 w-9 place-items-center rounded-full border-2 border-white/45 bg-black/30 hover:border-white"
          >
            <ChevronDown className="h-4 w-4" />
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-sm">
          <MaturityBadge rating={card.maturity} />
          <span className="text-fg-2">{formatRuntime(card.durationSec)}</span>
          <span className="text-fg-2">{card.year}</span>
          <span className="rounded-[3px] border border-white/30 px-1 text-[10px] font-semibold text-fg-2">HD</span>
        </div>

        {progress !== undefined ? (
          <div className="flex items-center gap-3 text-xs text-fg-2">
            <div className="h-[3px] flex-1 bg-white/25">
              <div className="h-full bg-accent" style={{ width: `${progress * 100}%` }} />
            </div>
            {formatRuntime(Math.max(card.durationSec * (1 - progress), 1))} left
          </div>
        ) : (
          <ul className="flex flex-wrap items-center gap-x-2 text-sm text-fg">
            {card.genres.slice(0, 3).map((g, i) => (
              <li key={g} className="flex items-center gap-2">
                {i > 0 && <span className="h-1 w-1 rounded-full bg-muted" aria-hidden />}
                {g}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
