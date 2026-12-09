"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

interface ViewerImage {
  id: string;
  url: string;
}

// 图片灯箱: 横向轨道滑动切换(丝滑), 边界阻尼, Esc/方向键
export default function ImageViewer({
  images,
  index: initialIndex,
  onClose,
}: {
  images: ViewerImage[];
  index: number;
  onClose: () => void;
}) {
  const [index, setIndex] = useState(initialIndex);
  const [dragX, setDragX] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startXRef = useRef(0);
  const dragXRef = useRef(0);
  const draggingRef = useRef(false);
  const trackRef = useRef<HTMLDivElement>(null);

  const multi = images.length > 1;
  const last = images.length - 1;

  useEffect(() => {
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowLeft") setIndex((i) => Math.max(0, i - 1));
      if (e.key === "ArrowRight") setIndex((i) => Math.min(last, i + 1));
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = "";
      window.removeEventListener("keydown", onKey);
    };
  }, [onClose, last]);

  function onTouchStart(e: React.TouchEvent) {
    if (!multi) return;
    draggingRef.current = true;
    setDragging(true);
    startXRef.current = e.touches[0].clientX;
  }

  function onTouchMove(e: React.TouchEvent) {
    if (!draggingRef.current) return;
    let dx = e.touches[0].clientX - startXRef.current;
    // 边界阻尼
    if ((index === 0 && dx > 0) || (index === last && dx < 0)) {
      dx = dx * 0.3;
    }
    dragXRef.current = dx;
    setDragX(dx);
  }

  function onTouchEnd() {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    setDragging(false);
    const dx = dragXRef.current;
    const width = trackRef.current?.offsetWidth || 320;
    const atEdge = (index === 0 && dx > 0) || (index === last && dx < 0);
    if (Math.abs(dx) > width / 3 && !atEdge) {
      setIndex((i) => (dx < 0 ? Math.min(last, i + 1) : Math.max(0, i - 1)));
    }
    dragXRef.current = 0;
    setDragX(0);
  }

  return createPortal(
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center bg-black/85 backdrop-blur-sm"
      onClick={onClose}
    >
      {/* 图片横向轨道 */}
      <div
        ref={trackRef}
        className="w-full overflow-hidden"
        style={{ touchAction: "pan-y" }}
        onClick={(e) => e.stopPropagation()}
        onTouchStart={onTouchStart}
        onTouchMove={onTouchMove}
        onTouchEnd={onTouchEnd}
        onTouchCancel={onTouchEnd}
      >
        <div
          className="flex items-center"
          style={{
            transform: `translateX(calc(${-index * 100}% + ${dragX}px))`,
            transition: dragging
              ? "none"
              : "transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)",
          }}
        >
          {images.map((img) => (
            <div
              key={img.id}
              className="flex w-full shrink-0 items-center justify-center px-4"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={img.url}
                alt=""
                draggable={false}
                className="max-h-[85vh] max-w-full select-none rounded-lg object-contain shadow-2xl"
              />
            </div>
          ))}
        </div>
      </div>

      {/* 关闭 */}
      <button
        onClick={onClose}
        aria-label="关闭"
        className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-black/50 text-white backdrop-blur-md transition hover:bg-black/70"
      >
        <X size={22} />
      </button>

      {/* 计数 */}
      {multi && (
        <span className="absolute bottom-6 left-1/2 -translate-x-1/2 rounded-full bg-black/50 px-3 py-1 text-sm tabular-nums text-white/90 backdrop-blur-md">
          {index + 1} / {images.length}
        </span>
      )}
    </div>,
    document.body
  );
}
