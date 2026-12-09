"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import {
  ImagePlus,
  Loader2,
  Play,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export interface UploadedMedia {
  id?: string; // 已有媒体在库中的 id；新上传的为空 -> 后端创建
  type: string; // image | video
  url: string;
  thumbUrl?: string;
  sortOrder: number;
}

const MAX_MEDIA = 9;

// 媒体上传控件: 选文件 -> 直传 /api/upload (服务端转 OSS) -> 收集元数据随表单提交
// 同时支持点击缩略图全屏预览 (lightbox)
export default function MediaUploader({
  media,
  onChange,
}: {
  media: UploadedMedia[];
  onChange: (m: UploadedMedia[]) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [lightboxIndex, setLightboxIndex] = useState<number | null>(null);

  async function onSelect(e: React.ChangeEvent<HTMLInputElement>) {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    setError("");
    setUploading(true);
    try {
      const room = Math.max(0, MAX_MEDIA - media.length);
      const batch = files.slice(0, room);
      if (files.length > room) {
        setError(`最多上传 ${MAX_MEDIA} 个媒体`);
      }
      const uploaded: UploadedMedia[] = [];
      for (const file of batch) {
        const fd = new FormData();
        fd.append("file", file);
        const res = await fetch("/api/upload", { method: "POST", body: fd });
        if (!res.ok) {
          const d = await res.json().catch(() => ({}));
          throw new Error(d.error || "上传失败");
        }
        const d = await res.json();
        uploaded.push({
          type: d.type === "video" ? "video" : "image",
          url: d.url,
          thumbUrl: d.thumbUrl,
          sortOrder: media.length + uploaded.length,
        });
      }
      onChange([...media, ...uploaded]);
    } catch (err: any) {
      setError(err.message || "上传出错");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  function remove(idx: number) {
    onChange(media.filter((_, i) => i !== idx));
  }

  const canAdd = media.length < MAX_MEDIA && !uploading;

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-[var(--text)]">图片 / 视频</p>
          <p className="text-xs text-[var(--muted)]">
            最多 {MAX_MEDIA} 个，支持多选 · 点击缩略图可全屏预览
          </p>
        </div>
        <span className="text-xs tabular-nums text-[var(--muted)]">
          {media.length}/{MAX_MEDIA}
        </span>
      </div>

      {error && <p className="text-xs text-red-500">{error}</p>}

      <div className="grid grid-cols-3 gap-2 sm:grid-cols-4">
        {media.map((m, i) => (
          <div key={`${m.url}-${i}`} className="group relative aspect-square">
            {/* 缩略图（点击打开全屏预览） */}
            <button
              type="button"
              onClick={() => setLightboxIndex(i)}
              aria-label="查看大图"
              className="block h-full w-full cursor-pointer overflow-hidden rounded-2xl ring-1 ring-[var(--border)] transition hover:ring-2 hover:ring-[var(--brand)] active:scale-[0.98]"
            >
              {m.type === "image" ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={m.thumbUrl || m.url}
                  alt=""
                  className="h-full w-full object-cover"
                />
              ) : (
                <div className="relative h-full w-full bg-black/5">
                  <video
                    src={m.url}
                    muted
                    playsInline
                    preload="metadata"
                    className="h-full w-full object-cover"
                  />
                  <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                    <Play size={22} className="fill-white text-white" />
                  </span>
                </div>
              )}
            </button>
            {/* 移除按钮（独立点击，stopPropagation 防止误触预览） */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                remove(i);
              }}
              aria-label="移除"
              className="absolute right-1.5 top-1.5 z-10 flex h-7 w-7 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/70 sm:opacity-0 sm:group-hover:opacity-100"
            >
              <X size={14} />
            </button>
          </div>
        ))}

        {canAdd && (
          <label className="publish-add-tile relative flex aspect-square cursor-pointer flex-col items-center justify-center gap-1.5 rounded-2xl transition active:scale-[0.98]">
            {uploading ? (
              <Loader2 size={22} className="animate-spin text-[var(--brand)]" />
            ) : (
              <ImagePlus size={22} className="text-[var(--brand)]" />
            )}
            <span className="text-xs text-[var(--muted)]">
              {uploading ? "上传中" : "添加"}
            </span>
            <input
              ref={inputRef}
              type="file"
              multiple
              accept="image/*,video/*"
              onChange={onSelect}
              disabled={uploading}
              className="hidden"
            />
          </label>
        )}
      </div>

      {/* 全屏预览 lightbox */}
      {lightboxIndex !== null && media[lightboxIndex] && (
        <MediaLightbox
          items={media}
          index={lightboxIndex}
          onIndexChange={setLightboxIndex}
          onClose={() => setLightboxIndex(null)}
        />
      )}
    </div>
  );
}

/* ---------- 全屏预览 ---------- */

function MediaLightbox({
  items,
  index,
  onIndexChange,
  onClose,
}: {
  items: UploadedMedia[];
  index: number;
  onIndexChange: (i: number) => void;
  onClose: () => void;
}) {
  const current = items[index];
  const hasPrev = index > 0;
  const hasNext = index < items.length - 1;

  // 锁定 body 滚动
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // 键盘: ESC 关闭, ←/→ 切换
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
      else if (e.key === "ArrowLeft" && hasPrev) onIndexChange(index - 1);
      else if (e.key === "ArrowRight" && hasNext) onIndexChange(index + 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [index, hasPrev, hasNext, onIndexChange, onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[200] flex items-center justify-center">
      {/* 黑色背景 */}
      <div
        className="absolute inset-0 bg-black/90 backdrop-blur-sm"
        onClick={onClose}
      />
      {/* 主内容 */}
      <div className="relative z-10 flex h-full w-full items-center justify-center p-4 sm:p-8">
        {current.type === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={current.url}
            src={current.url}
            alt=""
            className="max-h-[88vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        ) : (
          <video
            key={current.url}
            src={current.url}
            controls
            autoPlay
            playsInline
            className="max-h-[88vh] max-w-[92vw] rounded-lg object-contain shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          />
        )}
      </div>

      {/* 顶部: 关闭 + 计数 */}
      <div className="absolute left-0 right-0 top-0 z-20 flex items-center justify-between p-3 sm:p-5">
        <span className="rounded-full bg-black/55 px-3 py-1 text-xs text-white tabular-nums backdrop-blur-sm">
          {index + 1} / {items.length}
        </span>
        <button
          type="button"
          onClick={onClose}
          aria-label="关闭预览"
          className="flex h-10 w-10 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/75"
        >
          <X size={20} />
        </button>
      </div>

      {/* 左右切换 */}
      {hasPrev && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onIndexChange(index - 1);
          }}
          aria-label="上一张"
          className="absolute left-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/75 sm:left-5 sm:h-12 sm:w-12"
        >
          <ChevronLeft size={22} />
        </button>
      )}
      {hasNext && (
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            onIndexChange(index + 1);
          }}
          aria-label="下一张"
          className="absolute right-2 top-1/2 z-20 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-black/55 text-white backdrop-blur-sm transition hover:bg-black/75 sm:right-5 sm:h-12 sm:w-12"
        >
          <ChevronRight size={22} />
        </button>
      )}
    </div>,
    document.body
  );
}
