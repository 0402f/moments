"use client";

import { useState } from "react";
import { FileText, EyeOff, Heart, MessageSquare } from "lucide-react";
import PostManager, { PostItem } from "./PostManager";

interface Stats {
  total: number;
  hiddenCount: number;
  likeCount: number;
  commentCount: number;
}

export default function PostsOverview({
  initialData,
  initialStats,
}: {
  initialData: Parameters<typeof PostManager>[0]["initialData"];
  initialStats: Stats;
}) {
  const [stats, setStats] = useState<Stats>(initialStats);

  const statItems = [
    { label: "全部说说", value: stats.total, icon: FileText, color: "bg-blue-500/15 text-blue-400" },
    { label: "已隐藏", value: stats.hiddenCount, icon: EyeOff, color: "bg-zinc-500/15 text-zinc-400" },
    { label: "点赞", value: stats.likeCount, icon: Heart, color: "bg-rose-500/15 text-rose-400" },
    { label: "评论", value: stats.commentCount, icon: MessageSquare, color: "bg-amber-500/15 text-amber-400" },
  ];

  // 删除说说：总数 -1，若该说说当时隐藏则隐藏数 -1，并扣减其点赞/评论
  const handleDeleted = (post: PostItem) => {
    setStats((s) => ({
      total: Math.max(0, s.total - 1),
      hiddenCount: post.visible ? s.hiddenCount : Math.max(0, s.hiddenCount - 1),
      likeCount: Math.max(0, s.likeCount - (post.counts?.likes ?? 0)),
      commentCount: Math.max(0, s.commentCount - (post.counts?.comments ?? 0)),
    }));
  };

  // 切换可见性：隐藏 ⇄ 显示，隐藏计数相应增减
  const handleToggled = (post: PostItem, visible: boolean) => {
    setStats((s) => ({
      ...s,
      hiddenCount: visible ? s.hiddenCount + 1 : Math.max(0, s.hiddenCount - 1),
    }));
  };

  return (
    <div className="space-y-5 admin-fade-up">
      {/* 页头 + 统计 */}
      <section className="admin-hero">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-xl font-semibold tracking-tight">说说管理</h1>
            <p className="mt-1 text-sm text-[var(--muted)]">
              管理全站说说 · 支持搜索、时间筛选、编辑、隐藏与删除
            </p>
          </div>
        </div>

        {/* 统计条（客户端实时更新） */}
        <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {statItems.map((s) => {
            const Icon = s.icon;
            return (
              <div key={s.label} className="flex items-center gap-2.5 rounded-xl bg-[var(--surface-2)] px-3 py-2.5">
                <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${s.color}`}>
                  <Icon size={15} />
                </div>
                <div>
                  <div className="text-base font-bold leading-tight text-[var(--text)]">{s.value}</div>
                  <div className="text-xs text-[var(--muted)]">{s.label}</div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <PostManager
        initialData={initialData}
        onDeleted={handleDeleted}
        onToggled={handleToggled}
      />
    </div>
  );
}
