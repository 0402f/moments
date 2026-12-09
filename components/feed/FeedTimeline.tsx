"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import PostCard from "@/components/feed/PostCard";
import DateJumpFab from "@/components/feed/DateJumpFab";
import {
  dayLabelShanghai,
  groupPostsByDay,
  type FeedPost,
} from "@/lib/feedDate";

/** SSR 用固定月日, 挂载后再显示「今天/昨天」 */
function stableDayLabel(dateStr: string): string {
  const [, m, d] = dateStr.split("-").map(Number);
  return `${m}月${d}日`;
}

type Props = {
  initialPosts: FeedPost[];
  likedIds: string[];
};

export default function FeedTimeline({ initialPosts, likedIds }: Props) {
  const [posts, setPosts] = useState<FeedPost[]>(initialPosts);
  const liked = useMemo(() => new Set(likedIds), [likedIds]);
  const [jumping, setJumping] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const groups = useMemo(() => groupPostsByDay(posts), [posts]);

  const scrollToDay = useCallback((date: string) => {
    const el = document.getElementById(`day-${date}`);
    if (!el) return false;
    el.scrollIntoView({ behavior: "smooth", block: "start" });
    return true;
  }, []);

  const jumpToDate = useCallback(
    async (date: string) => {
      if (scrollToDay(date)) return;

      setJumping(true);
      try {
        const res = await fetch(`/api/posts?on=${encodeURIComponent(date)}`);
        if (!res.ok) return;
        const dayPosts: FeedPost[] = await res.json();
        const normalized = dayPosts.map((p) => ({
          ...p,
          createdAt:
            typeof p.createdAt === "string"
              ? p.createdAt
              : new Date(p.createdAt as unknown as string).toISOString(),
        }));

        setPosts((prev) => {
          const map = new Map(prev.map((p) => [p.id, p]));
          for (const p of normalized) map.set(p.id, p);
          return Array.from(map.values()).sort(
            (a, b) =>
              new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
          );
        });

        // 等 DOM 插入后再滚
        requestAnimationFrame(() => {
          requestAnimationFrame(() => scrollToDay(date));
        });
      } finally {
        setJumping(false);
      }
    },
    [scrollToDay]
  );

  if (posts.length === 0) {
    return (
      <div className="py-20 text-center">
        <p className="text-lg font-semibold text-[var(--text)]">还没有说说</p>
        <p className="mt-1 text-sm text-[var(--muted)]">等主人发布第一条吧。</p>
      </div>
    );
  }

  return (
    <>
      <div className="feed-timeline space-y-5 pt-4">
        {groups.map((g) => (
          <section
            key={g.date}
            id={`day-${g.date}`}
            className="feed-day scroll-mt-3"
          >
            <div className="feed-day-sticky sticky top-0 z-10 -mx-1 mb-3 px-1 py-1.5 backdrop-blur-md">
              <div className="feed-day-label inline-flex items-center rounded-full border border-[var(--hairline)] bg-[color-mix(in_srgb,var(--card)_88%,transparent)] px-3 py-1 text-sm font-semibold text-[var(--text)] shadow-sm">
                <span suppressHydrationWarning>
                  {mounted ? dayLabelShanghai(g.date) : stableDayLabel(g.date)}
                </span>
                <span className="ml-2 text-xs font-normal text-[var(--muted)]">
                  {g.posts.length} 条
                </span>
              </div>
            </div>
            <div className="space-y-4">
              {g.posts.map((p) => (
                <PostCard
                  key={p.id}
                  post={p}
                  initialLiked={liked.has(p.id)}
                />
              ))}
            </div>
          </section>
        ))}
      </div>

      <DateJumpFab onJump={jumpToDate} jumping={jumping} />
    </>
  );
}
