"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useOptimistic,
  useState,
  useSyncExternalStore,
  useTransition,
  type ReactNode,
} from "react";
import { toggleMyList } from "@/lib/actions/viewer";
import type { TitleCard } from "@/lib/media";

type ViewerProfile = { id: string; name: string; avatar: number; isKids: boolean };

type Ctx = {
  profile: ViewerProfile;
  profiles: ViewerProfile[];
  catalog: TitleCard[];
  byId: (id: string) => TitleCard | undefined;
  inList: (id: string) => boolean;
  toggleList: (id: string) => void;
  detailsId: string | null;
  openDetails: (id: string) => void;
  closeDetails: () => void;
  previewMuted: boolean;
  setPreviewMuted: (m: boolean) => void;
};

const ViewerContext = createContext<Ctx | null>(null);

export function useViewer() {
  const ctx = useContext(ViewerContext);
  if (!ctx) throw new Error("useViewer must be used inside <ViewerProvider>");
  return ctx;
}

const MUTE_KEY = "interval:preview-muted";
const muteListeners = new Set<() => void>();
function subscribeMute(l: () => void) {
  muteListeners.add(l);
  return () => muteListeners.delete(l);
}

export default function ViewerProvider({
  profile,
  profiles,
  catalog,
  myListIds,
  children,
}: {
  profile: ViewerProfile;
  profiles: ViewerProfile[];
  catalog: TitleCard[];
  myListIds: string[];
  children: ReactNode;
}) {
  // ---- My List, updated optimistically ----
  const [list, setList] = useState(() => new Set(myListIds));
  const [prevIds, setPrevIds] = useState(myListIds);
  if (prevIds !== myListIds) {
    // Server sent a fresh list (e.g. after navigation): adopt it.
    setPrevIds(myListIds);
    setList(new Set(myListIds));
  }
  const [optimistic, applyOptimistic] = useOptimistic(list, (s, id: string) => {
    const next = new Set(s);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    return next;
  });
  const [, startTransition] = useTransition();

  const toggleList = useCallback((id: string) => {
    startTransition(async () => {
      applyOptimistic(id);
      const listed = await toggleMyList(id);
      setList((s) => {
        const next = new Set(s);
        if (listed) next.add(id);
        else next.delete(id);
        return next;
      });
    });
  }, [applyOptimistic]);

  // ---- Details modal, kept in the URL (?title=id) so Back closes it ----
  const [detailsId, setDetailsId] = useState<string | null>(null);
  useEffect(() => {
    const read = () => setDetailsId(new URLSearchParams(location.search).get("title"));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const openDetails = useCallback((id: string) => {
    const url = new URL(location.href);
    url.searchParams.set("title", id);
    history.pushState({ details: true }, "", url);
    setDetailsId(id);
  }, []);

  const closeDetails = useCallback(() => {
    if (history.state?.details) {
      history.back();
    } else {
      const url = new URL(location.href);
      url.searchParams.delete("title");
      history.replaceState(null, "", url);
      setDetailsId(null);
    }
  }, []);

  // ---- Preview sound preference ----
  const previewMuted = useSyncExternalStore(
    subscribeMute,
    () => localStorage.getItem(MUTE_KEY) !== "0",
    () => true,
  );
  const setPreviewMuted = useCallback((m: boolean) => {
    localStorage.setItem(MUTE_KEY, m ? "1" : "0");
    muteListeners.forEach((l) => l());
  }, []);

  const value = useMemo<Ctx>(() => {
    const map = new Map(catalog.map((t) => [t.id, t]));
    return {
      profile,
      profiles,
          catalog,
      byId: (id) => map.get(id),
      inList: (id) => optimistic.has(id),
      toggleList,
      detailsId,
      openDetails,
      closeDetails,
      previewMuted,
      setPreviewMuted,
    };
  }, [profile, profiles, catalog, optimistic, toggleList, detailsId, openDetails, closeDetails, previewMuted, setPreviewMuted]);

  return <ViewerContext value={value}>{children}</ViewerContext>;
}
