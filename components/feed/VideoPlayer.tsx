"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  Play,
  Pause,
  Maximize,
  X,
  Volume2,
  VolumeX,
  Loader2,
} from "lucide-react";

// 统一视频播放器:
// - feed 内: 静音 + 自动循环播放, 无控制条, 右下角时长标签, 点击进入全屏
// - 全屏: 大弹窗替代整屏黑底, 视频按原比例完整显示无黑边, 半透明背景模糊
export default function VideoPlayer({
  src,
  poster,
}: {
  src: string;
  poster?: string;
}) {
  const inlineRef = useRef<HTMLVideoElement>(null);
  const fsRef = useRef<HTMLVideoElement>(null);
  const barRef = useRef<HTMLDivElement>(null);

  const [fullscreen, setFullscreen] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [muted, setMuted] = useState(false);
  const [loading, setLoading] = useState(true);
  const [progress, setProgress] = useState(0);
  const [current, setCurrent] = useState(0);
  const [duration, setDuration] = useState(0);
  const [inlineDuration, setInlineDuration] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [centerFlash, setCenterFlash] = useState(false);
  const [dims, setDims] = useState({ w: 16, h: 9 });

  useEffect(() => {
    if (fullscreen) {
      document.body.style.overflow = "hidden";
      return () => {
        document.body.style.overflow = "";
      };
    }
  }, [fullscreen]);

  function openFullscreen() {
    inlineRef.current?.pause();
    setFullscreen(true);
    setPlaying(true);
    setLoading(true);
  }

  function closeFullscreen() {
    fsRef.current?.pause();
    setFullscreen(false);
  }

  function flashCenter() {
    setCenterFlash(true);
    setTimeout(() => setCenterFlash(false), 600);
  }

  function togglePlay() {
    const v = fsRef.current;
    if (!v) return;
    if (v.paused) v.play();
    else v.pause();
    flashCenter();
  }

  function toggleMute() {
    const v = fsRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  }

  function onTimeUpdate() {
    const v = fsRef.current;
    if (!v || !v.duration) return;
    setCurrent(v.currentTime);
    setProgress((v.currentTime / v.duration) * 100);
  }

  function seekByClientX(clientX: number) {
    const bar = barRef.current;
    const v = fsRef.current;
    if (!bar || !v || !v.duration) return;
    const rect = bar.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    v.currentTime = ratio * v.duration;
  }

  function fmt(s: number) {
    if (!isFinite(s) || s < 0) return "0:00";
    const m = Math.floor(s / 60);
    const sec = Math.floor(s % 60);
    return `${m}:${String(sec).padStart(2, "0")}`;
  }

  return (
    <>
      {/* ===== feed 内: 静音循环迷你播放器 ===== */}
      <div
        className="group relative aspect-[4/5] max-h-[60vh] max-w-[240px] cursor-pointer overflow-hidden rounded-2xl bg-black shadow-sm"
        onClick={openFullscreen}
      >
        <video
          ref={inlineRef}
          src={src}
          poster={poster}
          muted
          loop
          autoPlay
          playsInline
          preload="metadata"
          onLoadedMetadata={(e) =>
            setInlineDuration(e.currentTarget.duration)
          }
          className="absolute inset-0 h-full w-full object-cover"
        />
        <span className="pointer-events-none absolute inset-0 flex items-center justify-center opacity-0 transition group-hover:opacity-100">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-sm">
            <Maximize size={20} />
          </span>
        </span>
        {inlineDuration > 0 && (
          <span className="absolute bottom-2 right-2 rounded-md bg-black/55 px-1.5 py-0.5 text-[11px] font-medium tabular-nums text-white backdrop-blur-sm">
            {fmt(inlineDuration)}
          </span>
        )}
      </div>

      {/* ===== 全屏播放（弹窗式，Portal 挂到 body 避开父级 transform/filter 拦截） ===== */}
      {fullscreen &&
        typeof window !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[200] flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
            onClick={closeFullscreen}
          >
          <div
            className="relative w-full overflow-hidden rounded-3xl bg-black shadow-2xl ring-1 ring-white/10"
            style={{
              aspectRatio: `${dims.w} / ${dims.h}`,
              maxWidth: "92vw",
              maxHeight: "88vh",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <video
              ref={fsRef}
              src={src}
              autoPlay
              playsInline
              preload="auto"
              onClick={togglePlay}
              onPlay={() => {
                setPlaying(true);
                setLoading(false);
              }}
              onPause={() => setPlaying(false)}
              onTimeUpdate={onTimeUpdate}
              onLoadedMetadata={(e) => {
                setDuration(e.currentTarget.duration);
                const v = e.currentTarget;
                if (v.videoWidth && v.videoHeight) {
                  setDims({ w: v.videoWidth, h: v.videoHeight });
                }
              }}
              onWaiting={() => setLoading(true)}
              onCanPlay={() => setLoading(false)}
              onSeeked={onTimeUpdate}
              className="h-full w-full object-contain"
            />

            {/* 顶部关闭 */}
            <button
              onClick={closeFullscreen}
              aria-label="关闭"
              className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition hover:bg-black/70"
            >
              <X size={20} />
            </button>

            {/* 加载中 */}
            {loading && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <Loader2 size={36} className="animate-spin text-white/70" />
              </div>
            )}

            {/* 中央反馈 */}
            {centerFlash && (
              <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
                <span className="center-pop flex h-20 w-20 items-center justify-center rounded-full bg-black/40 text-white backdrop-blur-md">
                  {playing ? (
                    <Play size={34} className="ml-1" />
                  ) : (
                    <Pause size={34} />
                  )}
                </span>
              </div>
            )}

            {/* 底部毛玻璃控制条 */}
            <div className="absolute inset-x-0 bottom-0 p-3">
              <div className="rounded-2xl border border-white/10 bg-black/40 p-3 shadow-lg backdrop-blur-xl">
                <div className="flex items-center gap-3">
                  <button
                    onClick={togglePlay}
                    aria-label="播放/暂停"
                    className="shrink-0 text-white"
                  >
                    {playing ? <Pause size={22} /> : <Play size={22} />}
                  </button>

                  <div
                    ref={barRef}
                    className="relative h-1.5 flex-1 cursor-pointer rounded-full bg-white/25"
                    onPointerDown={(e) => {
                      e.currentTarget.setPointerCapture(e.pointerId);
                      setDragging(true);
                      seekByClientX(e.clientX);
                    }}
                    onPointerMove={(e) => {
                      if (dragging) seekByClientX(e.clientX);
                    }}
                    onPointerUp={() => setDragging(false)}
                    onPointerCancel={() => setDragging(false)}
                  >
                    <div
                      className="absolute inset-y-0 left-0 rounded-full bg-white"
                      style={{ width: `${progress}%` }}
                    />
                    <div
                      className={`absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white shadow transition-transform ${
                        dragging ? "h-4 w-4" : "h-3 w-3"
                      }`}
                      style={{ left: `${progress}%` }}
                    />
                  </div>

                  <span className="shrink-0 text-sm tabular-nums text-white/90">
                    {fmt(current)} / {fmt(duration)}
                  </span>

                  <button
                    onClick={toggleMute}
                    aria-label="声音开关"
                    className="shrink-0 text-white"
                  >
                    {muted ? <VolumeX size={20} /> : <Volume2 size={20} />}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>,
          document.body
        )}
    </>
  );
}
