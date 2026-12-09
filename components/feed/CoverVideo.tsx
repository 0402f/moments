"use client";

import { useEffect, useRef } from "react";

// 首页封面背景视频: iOS 兼容的自动播放处理
// - iOS Safari 自动播放要求: muted + playsInline(必须)
// - 即便属性齐全, iOS 在省电模式/数据网络/低优先级等情况下仍可能静默拒绝 autoplay
// - 这里在客户端挂载后显式 play() + 失败兜底 + 切回前台重试
export default function CoverVideo({
  src,
  poster,
}: {
  src: string;
  poster?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    const v = ref.current;
    if (!v) return;

    // 强制静音(iOS 自动播放的硬条件)
    v.muted = true;
    v.setAttribute("muted", "");
    v.setAttribute("playsinline", "");

    let cancelled = false;
    const tryPlay = () => {
      if (cancelled) return;
      const p = v.play();
      if (p && typeof p.catch === "function") {
        p.catch(() => {
          // autoplay 被拦截(常见于 iOS 省电模式/数据网络), 静默忽略
          // 用户首次交互后或切回前台时会重试
        });
      }
    };

    // 立即尝试一次
    tryPlay();

    // 元数据加载完成后再尝试一次(网络慢时第一波 autoplay 已被拒)
    const onLoaded = () => tryPlay();
    v.addEventListener("loadedmetadata", onLoaded);

    // 切回前台时重试
    const onVis = () => {
      if (document.visibilityState === "visible") tryPlay();
    };
    document.addEventListener("visibilitychange", onVis);

    return () => {
      cancelled = true;
      v.removeEventListener("loadedmetadata", onLoaded);
      document.removeEventListener("visibilitychange", onVis);
    };
  }, [src]);

  return (
    <video
      ref={ref}
      src={src}
      poster={poster}
      autoPlay
      muted
      loop
      playsInline
      preload="auto"
      className="h-full w-full object-cover"
    />
  );
}