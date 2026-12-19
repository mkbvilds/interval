"use client";

import type Hls from "hls.js";
import { forwardRef, useEffect, useImperativeHandle, useRef, type VideoHTMLAttributes } from "react";

type Props = Omit<VideoHTMLAttributes<HTMLVideoElement>, "src"> & {
  src: string;
  /** Seek here once metadata is loaded. */
  startAt?: number;
};

// A <video> that plays both direct files and HLS (.m3u8). Safari plays HLS
// natively; elsewhere hls.js is loaded on demand.
const VideoSurface = forwardRef<HTMLVideoElement, Props>(function VideoSurface(
  { src, startAt = 0, ...rest },
  ref,
) {
  const video = useRef<HTMLVideoElement>(null);
  useImperativeHandle(ref, () => video.current!);

  useEffect(() => {
    const el = video.current;
    if (!el) return;
    let hls: Hls | null = null;
    let cancelled = false;

    const seek = () => {
      if (startAt > 0 && el.currentTime < 1) el.currentTime = startAt;
    };
    el.addEventListener("loadedmetadata", seek, { once: true });

    const isHls = src.includes(".m3u8");
    if (isHls && !el.canPlayType("application/vnd.apple.mpegurl")) {
      import("hls.js").then(({ default: HlsCtor }) => {
        if (cancelled || !HlsCtor.isSupported()) return;
        hls = new HlsCtor({ startPosition: startAt || -1, capLevelToPlayerSize: true });
        hls.loadSource(src);
        hls.attachMedia(el);
      });
    } else {
      el.src = src;
      if (el.readyState >= 1) seek();
    }

    return () => {
      cancelled = true;
      el.removeEventListener("loadedmetadata", seek);
      hls?.destroy();
    };
  }, [src, startAt]);

  return <video ref={video} playsInline {...rest} />;
});

export default VideoSurface;
