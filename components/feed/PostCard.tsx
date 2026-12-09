"use client";

import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import Link from "next/link";
import { Heart, MessageCircle, MapPin } from "lucide-react";
import { useLoginModal } from "@/components/auth/LoginModalProvider";
import { usePostCounts } from "@/components/PostCountsProvider";
import MediaGallery from "./MediaGallery";

// 稳定绝对时间 (SSR / 首屏水合一致, 不依赖 Date.now)
function stableTime(iso: string): string {
  return new Intl.DateTimeFormat("zh-CN", {
    timeZone: "Asia/Shanghai",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date(iso));
}

// 相对时间 (朋友圈风格, 仅客户端挂载后使用)
function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const diff = Date.now() - then;
  const m = 60_000;
  const h = 60 * m;
  const d = 24 * h;
  if (diff < m) return "刚刚";
  if (diff < h) return `${Math.floor(diff / m)} 分钟前`;
  if (diff < d) return `${Math.floor(diff / h)} 小时前`;
  if (diff < 7 * d) return `${Math.floor(diff / d)} 天前`;
  return stableTime(iso);
}

// 解析天气快照 JSON
function parseWeather(
  raw?: string
): { text: string; temp: number; emoji?: string; city?: string } | null {
  if (!raw) return null;
  try {
    const w = JSON.parse(raw);
    if (w && typeof w.text === "string") return w;
  } catch {
    // ignore
  }
  return null;
}

// 单条说说卡片 (朋友圈风格, 移动优先)
export default function PostCard({
  post,
  initialLiked = false,
}: {
  post: any;
  initialLiked?: boolean;
}) {
  const { status } = useSession();
  const { openLogin } = useLoginModal();
  const { overrides } = usePostCounts();
  const override = overrides[post.id];

  const [liked, setLiked] = useState(initialLiked);
  const [likeCount, setLikeCount] = useState<number>(post._count?.likes ?? 0);
  // 首屏用稳定时间, 挂载后再切相对时间, 避免 SSR/CSR 跨分钟水合不一致
  const [timeLabel, setTimeLabel] = useState(() => stableTime(post.createdAt));
  // 评论数优先取全局覆盖值(评论后局部更新), 否则取 props
  const commentCount = override?.comments ?? post._count?.comments ?? 0;

  // 跨页导航复用组件时, 同步最新的点赞数/点赞状态
  useEffect(() => {
    setLikeCount(override?.likes ?? post._count?.likes ?? 0);
    setLiked(initialLiked);
  }, [override?.likes, post._count?.likes, initialLiked]);

  useEffect(() => {
    const tick = () => setTimeLabel(relativeTime(post.createdAt));
    tick();
    const id = window.setInterval(tick, 60_000);
    return () => window.clearInterval(id);
  }, [post.createdAt]);

  async function toggleLike() {
    if (status !== "authenticated") {
      openLogin();
      return;
    }
    const res = await fetch(`/api/posts/${post.id}/like`, { method: "POST" });
    if (res.ok) {
      const d = await res.json();
      setLiked(d.liked);
      setLikeCount((c) => (d.liked ? c + 1 : c - 1));
    }
  }

  const name = post.author?.name || "主人";
  const avatar = post.author?.avatar;
  const letter = name.slice(0, 1).toUpperCase();
  const weather = parseWeather(post.weather);

  return (
    <article className="feed-card border border-[var(--hairline)] bg-[var(--card)] p-4">
      {/* 头部: 头像 + 昵称 + 时间 */}
      <div className="flex items-center gap-3">
        {avatar ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={avatar}
            alt=""
            className="h-10 w-10 shrink-0 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand)] to-[var(--brand-2)] text-base font-semibold text-white">
            {letter}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="truncate font-semibold text-[15px]">{name}</div>
          <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[var(--muted)]">
            <span suppressHydrationWarning>{timeLabel}</span>
            {((post.location && post.location !== "当前位置") ||
              weather?.city) && (
              <>
                <span className="opacity-40">·</span>
                <span className="inline-flex items-center gap-0.5">
                  <MapPin size={12} />
                  {(post.location !== "当前位置" && post.location) ||
                    weather?.city}
                </span>
              </>
            )}
            {weather && (
              <>
                <span className="opacity-40">·</span>
                <span className="inline-flex items-center gap-0.5">
                  <span>{weather.emoji}</span>
                  <span>{weather.text}</span>
                  <span>{weather.temp}°C</span>
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* 文字内容 */}
      {post.content && (
        <p className="mt-3 whitespace-pre-wrap break-words text-[15px] leading-relaxed">
          {post.content}
        </p>
      )}

      {/* 媒体 */}
      {post.media?.length > 0 && <MediaGallery media={post.media} />}

      {/* 操作栏 */}
      <div className="mt-3 flex items-center gap-1 border-t border-[var(--hairline)] pt-2">
        <button
          onClick={toggleLike}
          className={`flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm transition ${
            liked ? "text-red-500" : "text-[var(--muted)] hover:text-red-500"
          }`}
        >
          <Heart size={18} fill={liked ? "currentColor" : "none"} />
          <span>{likeCount}</span>
        </button>
        <Link
          href={`/post/${post.id}`}
          className="flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-sm text-[var(--muted)] transition hover:text-[var(--brand)]"
        >
          <MessageCircle size={18} />
          <span>{commentCount}</span>
        </Link>
      </div>

      {/* 相册主题: 拍立得底部手写感日期 */}
      <div className="polaroid-caption" aria-hidden suppressHydrationWarning>
        {timeLabel}
        {(post.location && post.location !== "当前位置"
          ? ` · ${post.location}`
          : "") || ""}
      </div>
    </article>
  );
}
