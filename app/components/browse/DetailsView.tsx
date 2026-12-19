"use client";

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { formatRuntime, type TitleCard } from "@/lib/media";
import VideoSurface from "../player/VideoSurface";
import { CheckIcon, CloseIcon, PlayIcon, PlusIcon, VolumeIcon } from "../ui/icons";
import MaturityBadge from "../ui/MaturityBadge";
import { useViewer } from "./ViewerProvider";
import Backdrop from "../ui/Backdrop";

/** Mounted once in the app layout; opens whenever ?title=id is in the URL. */
export function DetailsModal() {
  const { detailsId, byId, closeDetails } = useViewer();
  const card = detailsId ? byId(detailsId) : undefined;
  const closeBtn = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!card) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeBtn.current?.focus();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && closeDetails();
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [card, closeDetails]);

  if (!card) return null;

  return createPortal(
    <div
      className="fixed inset-0 z-[60] animate-fade-in overflow-y-auto bg-black/75"
      onMouseDown={(e) => e.target === e.currentTarget && closeDetails()}
      role="dialog"
      aria-modal="true"
      aria-label={card.name}
    >
      <div className="mx-auto my-0 w-full max-w-[880px] animate-rise overflow-hidden bg-bg-2 shadow-2xl sm:my-8 sm:rounded-lg">
        <DetailsView key={card.id} card={card} onClose={closeDetails} closeRef={closeBtn} />
      </div>
    </div>,
    document.body,
  );
}

export function DetailsView({
  card,
  onClose,
  closeRef,
}: {
  card: TitleCard;
  onClose?: () => void;
  closeRef?: React.Ref<HTMLButtonElement>;
}) {
  const { catalog, inList, toggleList, previewMuted, setPreviewMuted, openDetails } = useViewer();
  const [play, setPlay] = useState(false);
  const [ready, setReady] = useState(false);
  const listed = inList(card.id);

  useEffect(() => {
    const t = setTimeout(() => setPlay(true), 900);
    return () => clearTimeout(t);
  }, []);

  const similar = useMemo(
    () =>
      catalog
        .filter((t) => t.id !== card.id)
        .map((t) => ({ t, score: t.genres.filter((g) => card.genres.includes(g)).length }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .map((x) => x.t)
        .slice(0, 9),
    [catalog, card],
  );

  return (
    <article>
      <header className="relative aspect-video w-full bg-black">
        <Backdrop src={card.backdrop} seed={card.name} className="absolute inset-0 h-full w-full object-cover" />
        {play && card.src && (
          <VideoSurface
            src={card.src}
            startAt={card.previewAtSec}
            autoPlay
            loop
            muted={previewMuted}
            onPlaying={() => setReady(true)}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ${ready ? "opacity-100" : "opacity-0"}`}
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-bg-2 via-bg-2/10 to-transparent" />

        {onClose && (
          <button
            ref={closeRef}
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="absolute top-4 right-4 grid h-9 w-9 place-items-center rounded-full bg-bg-2 text-white hover:bg-bg-4"
          >
            <CloseIcon className="h-5 w-5" />
          </button>
        )}

        <div className="absolute right-6 bottom-[8%] left-6 sm:right-12 sm:left-12">
          <h2 className="max-w-[80%] font-display text-[clamp(2rem,6vw,3.75rem)] leading-[0.9] font-extrabold tracking-[-0.04em] drop-shadow-lg">
            {card.name}
          </h2>
          <div className="mt-5 flex items-center gap-2.5">
            <Link
              href={`/watch/${card.id}`}
              className="inline-flex items-center gap-2 rounded bg-white px-6 py-2 text-lg font-bold text-black hover:bg-white/80 sm:px-8"
            >
              <PlayIcon className="h-6 w-6" /> Play
            </Link>
            <CircleButton label={listed ? "Remove from My List" : "Add to My List"} onClick={() => toggleList(card.id)}>
              {listed ? <CheckIcon className="h-5 w-5" /> : <PlusIcon className="h-5 w-5" />}
            </CircleButton>
            {ready && (
              <CircleButton
                className="ml-auto"
                label={previewMuted ? "Unmute" : "Mute"}
                onClick={() => setPreviewMuted(!previewMuted)}
              >
                <VolumeIcon muted={previewMuted} className="h-5 w-5" />
              </CircleButton>
            )}
          </div>
        </div>
      </header>

      <div className="grid gap-6 px-6 pt-2 pb-10 sm:grid-cols-[2fr_1fr] sm:gap-10 sm:px-12">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-sm text-fg-2 sm:text-base">
            <span>{card.year}</span>
            <span>{formatRuntime(card.durationSec)}</span>
          </div>
          <div className="mt-2 flex items-center gap-2 text-sm text-fg-2">
            <MaturityBadge rating={card.maturity} />
            {card.genres.slice(0, 2).join(", ")}
          </div>
          {card.logline && <p className="mt-5 text-lg font-semibold">{card.logline}</p>}
          <p className="mt-2 leading-relaxed text-fg-2">{card.synopsis}</p>
        </div>
        <dl className="space-y-3 text-sm">
          {card.cast.length > 0 && <Meta label="Cast" values={card.cast} />}
          <Meta label={card.directors.length > 1 ? "Directors" : "Director"} values={card.directors} />
          <Meta label="Genres" values={card.genres} link />
        </dl>
      </div>

      {similar.length > 0 && (
        <section className="px-6 pb-10 sm:px-12">
          <h3 className="font-display text-2xl font-bold tracking-tight">More like this</h3>
          <ul className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {similar.map((t) => (
              <li key={t.id} className="overflow-hidden rounded bg-bg-4">
                <button type="button" onClick={() => openDetails(t.id)} className="group relative block aspect-video w-full text-left">
                  <Backdrop src={t.backdrop} seed={t.name} loading="lazy" className="h-full w-full object-cover" />
                  {t.durationSec > 0 && <span className="absolute top-2 right-2 rounded bg-black/60 px-1.5 text-xs">{formatRuntime(t.durationSec)}</span>}
                  <span className="absolute inset-0 grid place-items-center bg-black/40 opacity-0 transition group-hover:opacity-100">
                    <span className="grid h-11 w-11 place-items-center rounded-full border-2 border-white bg-black/50">
                      <PlayIcon className="ml-0.5 h-5 w-5" />
                    </span>
                  </span>
                </button>
                <div className="p-3.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold leading-tight">{t.name}</p>
                      <div className="mt-1.5 flex items-center gap-2 text-sm text-fg-2">
                        <MaturityBadge rating={t.maturity} />
                        {t.year}
                      </div>
                    </div>
                    <CircleButton
                      small
                      label={inList(t.id) ? "Remove from My List" : "Add to My List"}
                      onClick={() => toggleList(t.id)}
                    >
                      {inList(t.id) ? <CheckIcon className="h-4 w-4" /> : <PlusIcon className="h-4 w-4" />}
                    </CircleButton>
                  </div>
                  <p className="mt-2 line-clamp-4 text-sm text-fg-2">{t.synopsis}</p>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="border-t border-line px-6 py-8 text-sm sm:px-12">
        <h3 className="font-display text-2xl font-bold tracking-tight">
          About <span className="font-extrabold">{card.name}</span>
        </h3>
        <dl className="mt-4 space-y-2">
          <Meta label="Director" values={card.directors} />
          {card.cast.length > 0 && <Meta label="Cast" values={card.cast} />}
          <Meta label="Genres" values={card.genres} link />
          <Meta label="Maturity rating" values={[card.maturity]} />
          {card.credit && <Meta label="Licence" values={[card.credit]} />}
        </dl>
      </section>
    </article>
  );
}

function Meta({ label, values: all, link }: { label: string; values: string[]; link?: boolean }) {
  const values = all.filter(Boolean);
  if (!values.length) return null;
  return (
    <div>
      <dt className="inline text-muted">{label}: </dt>
      <dd className="inline text-fg-2">
        {values.map((v, i) => (
          <span key={v}>
            {link ? (
              <Link href={`/films?genre=${encodeURIComponent(v)}`} className="hover:underline">
                {v}
              </Link>
            ) : (
              v
            )}
            {i < values.length - 1 && ", "}
          </span>
        ))}
      </dd>
    </div>
  );
}

function CircleButton({
  label,
  onClick,
  children,
  small,
  className = "",
}: {
  label: string;
  onClick: () => void;
  children: React.ReactNode;
  small?: boolean;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={`grid shrink-0 place-items-center rounded-full border-2 border-white/50 bg-black/40 text-white transition hover:border-white ${
        small ? "h-8 w-8" : "h-11 w-11"
      } ${className}`}
    >
      {children}
    </button>
  );
}
