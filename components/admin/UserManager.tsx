"use client";

import { useState } from "react";
import { ShieldCheck, User as UserIcon } from "lucide-react";
import Switch from "@/components/ui/Switch";

interface UserItem {
  id: string;
  name?: string | null;
  email: string;
  avatar?: string | null;
  role: string;
  canPublish: boolean;
  createdAt: string;
  counts: { posts: number; comments: number; likes: number };
}

// 账户列表 + 发布权限开关 (移动端卡片 / 桌面端列表自适应)
export default function UserManager({ users }: { users: UserItem[] }) {
  const [list, setList] = useState<UserItem[]>(users);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function toggle(u: UserItem) {
    if (u.role === "owner") return;
    setBusyId(u.id);
    setError("");
    try {
      const res = await fetch(`/api/users/${u.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ canPublish: !u.canPublish }),
      });
      const d = await res.json();
      if (!res.ok) throw new Error(d.error || "操作失败");
      setList((prev) =>
        prev.map((x) => (x.id === u.id ? { ...x, canPublish: d.canPublish } : x))
      );
    } catch (err: any) {
      setError(err.message || "操作失败");
    } finally {
      setBusyId(null);
    }
  }

  return (
    <div className="space-y-3">
      {error && (
        <p className="rounded-2xl bg-red-500/10 px-4 py-2 text-sm text-red-400">{error}</p>
      )}

      {/* 桌面端: 列表 */}
      <div className="admin-panel hidden divide-y divide-[var(--hairline)] overflow-hidden md:block">
        {list.map((u) => (
          <div key={u.id} className="flex items-center gap-3 px-4 py-3.5">
            <Avatar u={u} />
            <div className="min-w-0 flex-1">
              <div className="truncate font-medium">{u.name || "未命名"}</div>
              <div className="truncate text-xs text-[var(--muted)]">{u.email}</div>
            </div>
            <RoleBadge role={u.role} />
            <div className="hidden w-36 text-right text-xs text-[var(--muted)] sm:block">
              {u.counts.posts} 说 · {u.counts.comments} 评 · {u.counts.likes} 赞
            </div>
            <Switch
              on={u.canPublish}
              disabled={u.role === "owner" || busyId === u.id}
              onClick={() => toggle(u)}
              label={u.role === "owner" ? "恒定开启" : u.canPublish ? "已开启" : "已关闭"}
            />
          </div>
        ))}
      </div>

      <div className="space-y-3 md:hidden">
        {list.map((u) => (
          <div key={u.id} className="admin-panel space-y-3 p-4">
            <div className="flex items-center gap-3">
              <Avatar u={u} />
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{u.name || "未命名"}</div>
                <div className="truncate text-xs text-[var(--muted)]">{u.email}</div>
              </div>
              <RoleBadge role={u.role} />
            </div>
            <div className="flex items-center justify-between border-t border-[var(--hairline)] pt-3">
              <span className="text-xs text-[var(--muted)]">
                {u.counts.posts} 说 · {u.counts.comments} 评 · {u.counts.likes} 赞
              </span>
              <Switch
                on={u.canPublish}
                disabled={u.role === "owner" || busyId === u.id}
                onClick={() => toggle(u)}
                label={u.role === "owner" ? "恒定开启" : u.canPublish ? "已开启" : "已关闭"}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function Avatar({ u }: { u: UserItem }) {
  const letter = (u.name || u.email || "?").slice(0, 1).toUpperCase();
  if (u.avatar)
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={u.avatar} alt="" className="h-10 w-10 rounded-full object-cover" />
    );
  return (
    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand)] to-[var(--brand-2)] text-sm font-semibold text-white">
      {letter}
    </div>
  );
}

function RoleBadge({ role }: { role: string }) {
  if (role === "owner")
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2 py-0.5 text-xs font-medium text-[var(--brand)]">
        <ShieldCheck size={12} /> 管理员
      </span>
    );
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--surface-2)] px-2 py-0.5 text-xs text-[var(--muted)]">
      <UserIcon size={12} /> 访客
    </span>
  );
}
