"use client";

import { useState, useCallback, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  Search,
  Trash2,
  Eye,
  EyeOff,
  Play,
  FileText,
  MessageSquare,
  Heart,
  MapPin,
  CloudSun,
  ChevronLeft,
  ChevronRight,
  Loader2,
  AlertTriangle,
  Check,
  X,
  Pencil,
  Calendar,
} from "lucide-react";

/* ---------- 类型 ---------- */

interface MediaItem {
  id: string;
  type: string;
  url: string;
  thumbUrl?: string | null;
}

interface PostAuthor {
  id: string;
  name: string | null;
  avatar: string | null;
}

export interface PostItem {
  id: string;
  content: string;
  type: string;
  location: string | null;
  weather: string | null;
  visible: boolean;
  createdAt: string;
  updatedAt: string;
  author: PostAuthor;
  media: MediaItem[];
  counts: { likes: number; comments: number };
}

interface PostsData {
  posts: PostItem[];
  total: number;
  page: number;
  size: number;
  pages: number;
}

/* ---------- 筛选常量 ---------- */

const VIS_TABS = [
  { key: "", label: "全部" },
  { key: "true", label: "已发布" },
  { key: "false", label: "已隐藏" },
];

const TIME_TABS = [
  { key: "", label: "全部" },
  { key: "7d", label: "近一周" },
  { key: "30d", label: "近一月" },
  { key: "90d", label: "近三月" },
  { key: "year", label: "今年" },
  { key: "custom", label: "自定义" },
];

/* ---------- 工具 ---------- */

function fmtDate(iso: string) {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function fmtRelative(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return "刚刚";
  if (m < 60) return `${m} 分钟前`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h} 小时前`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d} 天前`;
  const mo = Math.floor(d / 30);
  if (mo < 12) return `${mo} 个月前`;
  return `${Math.floor(mo / 12)} 年前`;
}

function truncate(s: string, len = 100) {
  if (s.length <= len) return s;
  return s.slice(0, len) + "…";
}

function parseWeather(w: string | null): { text: string; emoji: string } | null {
  if (!w) return null;
  try {
    return JSON.parse(w);
  } catch {
    return null;
  }
}

// 根据时间筛选 key + 自定义日期，算出 API 所需的 from / to（ISO）
function buildRange(
  timeKey: string,
  df: string,
  dt: string
): { from?: string; to?: string } {
  const now = new Date();
  if (timeKey === "7d") {
    const f = new Date(now);
    f.setDate(f.getDate() - 7);
    return { from: f.toISOString(), to: now.toISOString() };
  }
  if (timeKey === "30d") {
    const f = new Date(now);
    f.setDate(f.getDate() - 30);
    return { from: f.toISOString(), to: now.toISOString() };
  }
  if (timeKey === "90d") {
    const f = new Date(now);
    f.setDate(f.getDate() - 90);
    return { from: f.toISOString(), to: now.toISOString() };
  }
  if (timeKey === "year") {
    const f = new Date(now.getFullYear(), 0, 1);
    return { from: f.toISOString(), to: now.toISOString() };
  }
  if (timeKey === "custom") {
    const r: { from?: string; to?: string } = {};
    if (df) {
      const f = new Date(df + "T00:00:00");
      if (!isNaN(f.getTime())) r.from = f.toISOString();
    }
    if (dt) {
      const t = new Date(dt + "T23:59:59.999");
      if (!isNaN(t.getTime())) r.to = t.toISOString();
    }
    return r;
  }
  return {};
}

/* ---------- 主组件 ---------- */

export default function PostManager({
  initialData,
  onDeleted,
  onToggled,
}: {
  initialData: PostsData;
  onDeleted?: (post: PostItem) => void;
  onToggled?: (post: PostItem, visible: boolean) => void;
}) {
  const router = useRouter();
  const [data, setData] = useState<PostsData>(initialData);
  const [loading, setLoading] = useState(false);
  const [q, setQ] = useState("");
  const [visFilter, setVisFilter] = useState("");
  const [timeFilter, setTimeFilter] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<PostItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [msg, setMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout>>();

  const fetchPosts = useCallback(
    async (
      page = 1,
      override?: {
        q?: string;
        vis?: string;
        time?: string;
        dateFrom?: string;
        dateTo?: string;
      }
    ) => {
      setLoading(true);
      try {
        const sp = new URLSearchParams();
        sp.set("page", String(page));
        sp.set("size", String(data.size));
        const query = override?.q ?? q;
        const v = override?.vis ?? visFilter;
        const t = override?.time ?? timeFilter;
        const df = override?.dateFrom ?? dateFrom;
        const dt = override?.dateTo ?? dateTo;
        if (query) sp.set("q", query);
        if (v) sp.set("visible", v);
        const range = buildRange(t, df, dt);
        if (range.from) sp.set("from", range.from);
        if (range.to) sp.set("to", range.to);
        const res = await fetch(`/api/admin/posts?${sp.toString()}`);
        if (!res.ok) throw new Error("加载失败");
        setData(await res.json());
      } catch (err: any) {
        showMsg("err", err.message || "加载失败");
      } finally {
        setLoading(false);
      }
    },
    [q, visFilter, timeFilter, dateFrom, dateTo, data.size]
  );

  function showMsg(type: "ok" | "err", text: string) {
    setMsg({ type, text });
    setTimeout(() => setMsg(null), 3000);
  }

  function onSearch(val: string) {
    setQ(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => fetchPosts(1, { q: val }), 350);
  }

  function onVisChange(key: string) {
    setVisFilter(key);
    fetchPosts(1, { vis: key });
  }

  function onTimeChange(key: string) {
    setTimeFilter(key);
    fetchPosts(1, { time: key });
  }

  function onDateFromChange(val: string) {
    setDateFrom(val);
    fetchPosts(1, { time: "custom", dateFrom: val, dateTo });
  }

  function onDateToChange(val: string) {
    setDateTo(val);
    fetchPosts(1, { time: "custom", dateFrom, dateTo: val });
  }

  function clearCustom() {
    setDateFrom("");
    setDateTo("");
    setTimeFilter("");
    fetchPosts(1, { time: "", dateFrom: "", dateTo: "" });
  }

  function goPage(p: number) {
    if (p < 1 || p > data.pages || loading) return;
    fetchPosts(p);
  }

  async function doDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/admin/posts/${deleteTarget.id}`, { method: "DELETE" });
      if (!res.ok) throw new Error("删除失败");
      setData((prev) => ({
        ...prev,
        posts: prev.posts.filter((p) => p.id !== deleteTarget.id),
        total: prev.total - 1,
        pages: Math.ceil((prev.total - 1) / prev.size),
      }));
      showMsg("ok", "已删除");
      onDeleted?.(deleteTarget);
    } catch (err: any) {
      showMsg("err", err.message || "删除失败");
    } finally {
      setDeleting(false);
      setDeleteTarget(null);
    }
  }

  async function toggleVisible(p: PostItem) {
    try {
      const res = await fetch(`/api/admin/posts/${p.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visible: !p.visible }),
      });
      if (!res.ok) throw new Error("操作失败");
      setData((prev) => ({
        ...prev,
        posts: prev.posts.map((x) =>
          x.id === p.id ? { ...x, visible: !x.visible } : x
        ),
      }));
      showMsg("ok", p.visible ? "已隐藏" : "已发布");
      onToggled?.(p, !p.visible);
    } catch (err: any) {
      showMsg("err", err.message || "操作失败");
    }
  }

  function goEdit(p: PostItem) {
    router.push(`/admin/posts/${p.id}/edit`);
  }

  const activeFilters =
    (visFilter ? 1 : 0) + (timeFilter ? 1 : 0) + (q ? 1 : 0);

  return (
    <div className="space-y-4">
      {/* Toast */}
      {msg && (
        <div
          className={`toast-pop flex items-center gap-2 rounded-2xl px-4 py-2.5 text-sm ${
            msg.type === "ok"
              ? "bg-emerald-500/10 text-emerald-400"
              : "bg-red-500/10 text-red-400"
          }`}
        >
          {msg.type === "ok" ? <Check size={15} /> : <AlertTriangle size={15} />}
          {msg.text}
        </div>
      )}

      {/* ===== 工具栏：搜索 + 筛选（可见性 / 时间） ===== */}
      <div className="admin-panel space-y-3 p-3">
        {/* 搜索单行 */}
        <div className="relative">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-[var(--muted)]" />
          <input
            type="text"
            placeholder="搜索说说内容…"
            value={q}
            onChange={(e) => onSearch(e.target.value)}
            className="dash-input w-full py-2 pl-9 pr-8 text-sm"
          />
          {q && (
            <button
              onClick={() => { setQ(""); fetchPosts(1, { q: "" }); }}
              className="absolute right-2 top-1/2 -translate-y-1/2 rounded-md p-1 text-[var(--muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* 筛选行：窄屏两行布局 + 时间行支持横向滚动，避免「自定义」被裁掉 */}
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:items-center">
          {/* 状态组（3 个 pill，总能放下） */}
          <div className="flex shrink-0 items-center gap-2">
            <span className="text-xs text-[var(--muted)]">状态</span>
            <Pills tabs={VIS_TABS} active={visFilter} onChange={onVisChange} />
          </div>
          {/* 时间组（6 个 pill，窄屏允许横向滚动） */}
          <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 [scrollbar-width:none] sm:mx-0 sm:overflow-visible sm:px-0">
            <span className="shrink-0 text-xs text-[var(--muted)]">时间</span>
            <Pills tabs={TIME_TABS} active={timeFilter} onChange={onTimeChange} />
          </div>
        </div>

        {/* 自定义时间范围 */}
        {timeFilter === "custom" && (
          <div className="flex flex-wrap items-center gap-2 border-t border-[var(--hairline)] pt-3">
            <Calendar size={13} className="text-[var(--muted)]" />
            <input
              type="date"
              value={dateFrom}
              max={dateTo || undefined}
              onChange={(e) => onDateFromChange(e.target.value)}
              className="dash-input py-1.5 pl-2.5 pr-2 text-xs"
              style={{ colorScheme: "dark" }}
            />
            <span className="text-xs text-[var(--muted)]">至</span>
            <input
              type="date"
              value={dateTo}
              min={dateFrom || undefined}
              onChange={(e) => onDateToChange(e.target.value)}
              className="dash-input py-1.5 pl-2.5 pr-2 text-xs"
              style={{ colorScheme: "dark" }}
            />
            <button
              onClick={clearCustom}
              className="rounded-lg px-2 py-1 text-xs text-[var(--muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
            >
              清除
            </button>
          </div>
        )}
      </div>

      {/* ===== 统计条 ===== */}
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 px-1 text-xs text-[var(--muted)]">
        <span>
          共 <strong className="text-sm font-semibold text-[var(--text)]">{data.total}</strong> 条
        </span>
        {activeFilters > 0 && (
          <span className="admin-chip">{activeFilters} 个筛选生效</span>
        )}
        {q && <span className="admin-chip">"{truncate(q, 12)}"</span>}
        {data.pages > 1 && (
          <span className="ml-auto">
            第 {data.page} / {data.pages} 页
          </span>
        )}
      </div>

      {/* ===== 说说列表 ===== */}
      {loading && data.posts.length === 0 ? (
        <div className="admin-panel flex items-center justify-center py-24">
          <Loader2 size={22} className="animate-spin text-[var(--muted)]" />
        </div>
      ) : data.posts.length === 0 ? (
        <div className="admin-panel flex flex-col items-center justify-center gap-3 py-24 text-[var(--muted)]">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[var(--surface-2)]">
            <FileText size={28} strokeWidth={1.2} className="opacity-50" />
          </div>
          <div className="text-center">
            <p className="text-sm font-medium">暂无说说</p>
            <p className="mt-0.5 text-xs opacity-60">
              {q || visFilter || timeFilter ? "换个筛选条件试试" : "还没有发布过说说"}
            </p>
          </div>
        </div>
      ) : (
        <>
          {/* 桌面端：紧凑行式列表 */}
          <div className="admin-panel hidden divide-y divide-[var(--hairline)] overflow-hidden md:block">
            {data.posts.map((p) => (
              <DesktopRow
                key={p.id}
                post={p}
                onDelete={() => setDeleteTarget(p)}
                onToggleVisible={() => toggleVisible(p)}
                onEdit={() => goEdit(p)}
              />
            ))}
          </div>

          {/* 移动端：卡片列表 */}
          <div className="space-y-3 md:hidden">
            {data.posts.map((p) => (
              <MobileCard
                key={p.id}
                post={p}
                onDelete={() => setDeleteTarget(p)}
                onToggleVisible={() => toggleVisible(p)}
                onEdit={() => goEdit(p)}
              />
            ))}
          </div>
        </>
      )}

      {/* ===== 分页 ===== */}
      {data.pages > 1 && (
        <div className="flex items-center justify-center gap-1.5 pt-1">
          <button
            onClick={() => goPage(data.page - 1)}
            disabled={data.page <= 1 || loading}
            className="dash-btn flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--surface-2)] text-[var(--muted)] transition hover:text-[var(--text)] disabled:opacity-30"
          >
            <ChevronLeft size={15} />
          </button>
          {genPageNums(data.page, data.pages).map((n, i) =>
            n === -1 ? (
              <span key={`e-${i}`} className="px-1 text-xs text-[var(--muted)]">…</span>
            ) : (
              <button
                key={n}
                onClick={() => goPage(n)}
                disabled={loading}
                className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-medium transition disabled:opacity-30 ${
                  n === data.page
                    ? "bg-[var(--brand)] text-white shadow-sm"
                    : "bg-[var(--surface-2)] text-[var(--muted)] hover:text-[var(--text)]"
                }`}
              >
                {n}
              </button>
            )
          )}
          <button
            onClick={() => goPage(data.page + 1)}
            disabled={data.page >= data.pages || loading}
            className="dash-btn flex h-8 w-8 items-center justify-center rounded-lg bg-[var(--surface-2)] text-[var(--muted)] transition hover:text-[var(--text)] disabled:opacity-30"
          >
            <ChevronRight size={15} />
          </button>
        </div>
      )}

      {/* ===== 弹窗 ===== */}
      {deleteTarget && (
        <Modal
          title="确认删除"
          icon={<AlertTriangle size={18} className="text-red-400" />}
          busy={deleting}
          onConfirm={doDelete}
          onCancel={() => setDeleteTarget(null)}
          confirmText="确认删除"
          danger
        >
          <p className="text-sm leading-relaxed text-[var(--muted)]">
            删除后关联的 {deleteTarget.counts.comments} 条评论、{deleteTarget.counts.likes} 个点赞将一并清除，此操作不可撤销。
          </p>
          <div className="mt-3 max-h-28 overflow-y-auto rounded-xl bg-[var(--surface-2)] p-3">
            <p className="text-xs leading-relaxed text-[var(--muted)]">
              {truncate(deleteTarget.content, 150) || <span className="italic">(空内容)</span>}
            </p>
          </div>
        </Modal>
      )}
    </div>
  );
}

/* ---------- 分页页码生成 ---------- */

function genPageNums(current: number, total: number): number[] {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  if (current <= 4) return [1, 2, 3, 4, 5, -1, total];
  if (current >= total - 3) return [1, -1, total - 4, total - 3, total - 2, total - 1, total];
  return [1, -1, current - 1, current, current + 1, -1, total];
}

/* ---------- 统一「说说」徽章 ---------- */

function SayBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-lg bg-[var(--brand)]/15 px-2 py-0.5 text-xs font-medium text-[var(--brand)]">
      说说
    </span>
  );
}

function HiddenBadge() {
  return (
    <span className="inline-flex items-center gap-1 rounded-lg bg-zinc-500/15 px-2 py-0.5 text-xs text-zinc-400">
      <EyeOff size={11} /> 已隐藏
    </span>
  );
}

/* ---------- 桌面端行 ---------- */

function DesktopRow({
  post: p,
  onDelete,
  onToggleVisible,
  onEdit,
}: {
  post: PostItem;
  onDelete: () => void;
  onToggleVisible: () => void;
  onEdit: () => void;
}) {
  const weather = parseWeather(p.weather);
  const hasMedia = p.media.length > 0;

  return (
    <div className={`flex items-start gap-3 px-4 py-3.5 transition hover:bg-[var(--surface-2)] ${!p.visible ? "opacity-55" : ""}`}>
      {/* 统一色条 */}
      <div className="mt-0.5 h-full w-1 shrink-0 self-stretch rounded-full bg-[var(--brand)]/30" />

      {/* 主内容 */}
      <div className="min-w-0 flex-1">
        {/* 第一行：标签 + 时间 */}
        <div className="flex flex-wrap items-center gap-2">
          <SayBadge />
          {!p.visible && <HiddenBadge />}
          {p.location && (
            <span className="inline-flex items-center gap-0.5 text-xs text-[var(--muted)]">
              <MapPin size={11} /> {p.location}
            </span>
          )}
          {weather && (
            <span className="inline-flex items-center gap-0.5 text-xs text-[var(--muted)]">
              <CloudSun size={11} /> {weather.emoji} {weather.text}
            </span>
          )}
          <span className="ml-auto shrink-0 text-xs text-[var(--muted)]" title={fmtDate(p.createdAt)}>
            {fmtRelative(p.createdAt)}
          </span>
        </div>

        {/* 第二行：内容（空内容时整段不渲染） */}
        {p.content.trim() && (
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--text)]">
            {truncate(p.content, 120)}
          </p>
        )}

        {/* 第三行：媒体缩略图 + 统计 + 操作 */}
        <div className="mt-2 flex items-center gap-3">
          {/* 媒体 */}
          {hasMedia && (
            <div className="flex gap-1">
              {p.media.slice(0, 4).map((m) => (
                <div
                  key={m.id}
                  className="relative h-10 w-10 overflow-hidden rounded-md bg-black/10"
                >
                  {m.type === "video" ? (
                    <>
                      <video
                        src={m.url}
                        muted
                        playsInline
                        preload="metadata"
                        className="h-full w-full object-cover"
                      />
                      <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                        <Play size={12} className="fill-white text-white" />
                      </span>
                    </>
                  ) : (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={m.thumbUrl || m.url}
                      alt=""
                      className="h-full w-full object-cover"
                      loading="lazy"
                    />
                  )}
                </div>
              ))}
              {p.media.length > 4 && (
                <div className="flex h-10 w-10 items-center justify-center rounded-md bg-[var(--surface-2)] text-xs text-[var(--muted)]">
                  +{p.media.length - 4}
                </div>
              )}
            </div>
          )}

          {/* 统计 */}
          <div className="flex items-center gap-2.5 text-xs text-[var(--muted)]">
            <span className="inline-flex items-center gap-0.5">
              <Heart size={11} /> {p.counts.likes}
            </span>
            <span className="inline-flex items-center gap-0.5">
              <MessageSquare size={11} /> {p.counts.comments}
            </span>
          </div>

          {/* 操作 */}
          <div className="ml-auto flex shrink-0 items-center gap-0.5">
            <ActionBtn icon={<Pencil size={13} />} label="编辑" onClick={onEdit} />
            <ActionBtn
              icon={p.visible ? <EyeOff size={13} /> : <Eye size={13} />}
              label={p.visible ? "隐藏" : "显示"}
              onClick={onToggleVisible}
              className={p.visible ? "text-amber-400" : "text-emerald-400"}
            />
            <ActionBtn icon={<Trash2 size={13} />} label="删除" onClick={onDelete} className="text-red-400 hover:bg-red-500/10" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- 移动端卡片 ---------- */

function MobileCard({
  post: p,
  onDelete,
  onToggleVisible,
  onEdit,
}: {
  post: PostItem;
  onDelete: () => void;
  onToggleVisible: () => void;
  onEdit: () => void;
}) {
  const weather = parseWeather(p.weather);

  return (
    <div className={`admin-panel overflow-hidden ${!p.visible ? "opacity-55" : ""}`}>
      <div className="p-4">
        {/* 标签行 */}
        <div className="flex flex-wrap items-center gap-2">
          <SayBadge />
          {!p.visible && <HiddenBadge />}
          <span className="ml-auto text-xs text-[var(--muted)]">{fmtRelative(p.createdAt)}</span>
        </div>

        {/* 内容（空内容时不渲染） */}
        {p.content.trim() && (
          <p className="mt-2 text-sm leading-relaxed text-[var(--text)]">
            {truncate(p.content, 150)}
          </p>
        )}

        {/* 位置 + 天气 */}
        {(p.location || weather) && (
          <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-xs text-[var(--muted)]">
            {p.location && (
              <span className="inline-flex items-center gap-0.5">
                <MapPin size={11} /> {p.location}
              </span>
            )}
            {weather && (
              <span className="inline-flex items-center gap-0.5">
                <CloudSun size={11} /> {weather.emoji} {weather.text}
              </span>
            )}
          </div>
        )}

        {/* 媒体 */}
        {p.media.length > 0 && (
          <div className="mt-2.5 flex gap-1.5">
            {p.media.slice(0, 5).map((m) => (
              <div
                key={m.id}
                className={`relative h-12 w-12 overflow-hidden rounded-lg bg-black/10 ${m.type === "video" ? "ring-1 ring-purple-500/30" : ""}`}
              >
                {m.type === "video" ? (
                  <>
                    <video
                      src={m.url}
                      muted
                      playsInline
                      preload="metadata"
                      className="h-full w-full object-cover"
                    />
                    <span className="pointer-events-none absolute inset-0 flex items-center justify-center bg-black/25">
                      <Play size={14} className="fill-white text-white" />
                    </span>
                  </>
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={m.thumbUrl || m.url}
                    alt=""
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                )}
              </div>
            ))}
            {p.media.length > 5 && (
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-[var(--surface-2)] text-xs text-[var(--muted)]">
                +{p.media.length - 5}
              </div>
            )}
          </div>
        )}

        {/* 底部操作栏 */}
        <div className="-mx-4 -mb-4 mt-3 flex items-center border-t border-[var(--hairline)] px-4 py-2.5">
          <div className="flex items-center gap-3 text-xs text-[var(--muted)]">
            <span className="inline-flex items-center gap-0.5">
              <Heart size={12} /> {p.counts.likes}
            </span>
            <span className="inline-flex items-center gap-0.5">
              <MessageSquare size={12} /> {p.counts.comments}
            </span>
          </div>
          <div className="ml-auto flex items-center gap-0.5">
            <ActionBtn icon={<Pencil size={13} />} label="编辑" onClick={onEdit} />
            <ActionBtn
              icon={p.visible ? <EyeOff size={13} /> : <Eye size={13} />}
              label={p.visible ? "隐藏" : "显示"}
              onClick={onToggleVisible}
              className={p.visible ? "text-amber-400" : "text-emerald-400"}
            />
            <ActionBtn icon={<Trash2 size={13} />} label="删除" onClick={onDelete} className="text-red-400 hover:bg-red-500/10" />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ---------- 操作按钮 ---------- */

function ActionBtn({
  icon,
  label,
  onClick,
  className = "",
}: {
  icon: React.ReactNode;
  label: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      onClick={onClick}
      title={label}
      className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs text-[var(--muted)] transition hover:bg-[var(--surface-2)] hover:text-[var(--text)] ${className}`}
    >
      {icon}
      <span className="hidden lg:inline">{label}</span>
    </button>
  );
}

/* ---------- 分段筛选器 ---------- */

function Pills({
  tabs,
  active,
  onChange,
}: {
  tabs: { key: string; label: string }[];
  active: string;
  onChange: (k: string) => void;
}) {
  return (
    <div className="flex shrink-0 items-center gap-1 rounded-xl bg-[var(--surface-2)] p-0.5">
      {tabs.map((f) => (
        <button
          key={f.key}
          onClick={() => onChange(f.key)}
          className={`shrink-0 rounded-lg px-2 py-1 text-xs font-medium transition sm:px-2.5 ${
            active === f.key
              ? "bg-[var(--brand)] text-white shadow-sm"
              : "text-[var(--muted)] hover:text-[var(--text)]"
          }`}
        >
          {f.label}
        </button>
      ))}
    </div>
  );
}

/* ---------- 通用弹窗 ---------- */

function Modal({
  title,
  icon,
  children,
  confirmText = "确认",
  danger = false,
  busy = false,
  onConfirm,
  onCancel,
}: {
  title: string;
  icon?: React.ReactNode;
  children?: React.ReactNode;
  confirmText?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  // 锁定背景滚动，避免弹窗背后页面跟着滚
  // 锁定背景滚动，避免弹窗背后页面跟着滚
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // 通过 Portal 挂到 document.body，脱离父级链上任何 transform / filter / backdrop-filter 的影响，
  // 保证 fixed 定位始终相对视口，弹窗永远居中
  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-sm animate-[fadeIn_0.15s_ease]"
        onClick={onCancel}
      />
      <div className="admin-panel relative w-full max-w-md space-y-3.5 p-5 animate-[modalIn_0.2s_ease]">
        <div className="flex items-center gap-2.5">
          {icon}
          <h3 className="text-[15px] font-semibold">{title}</h3>
        </div>
        {children}
        <div className="flex justify-end gap-2 pt-1">
          <button
            onClick={onCancel}
            disabled={busy}
            className="rounded-xl px-4 py-2 text-xs text-[var(--muted)] transition hover:bg-[var(--surface-2)] disabled:opacity-40"
          >
            取消
          </button>
          <button
            onClick={onConfirm}
            disabled={busy}
            className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-medium text-white transition disabled:opacity-40 ${
              danger
                ? "bg-red-500 shadow-sm hover:bg-red-600"
                : "bg-[var(--brand)] shadow-sm hover:brightness-110"
            }`}
          >
            {busy && <Loader2 size={13} className="animate-spin" />}
            {confirmText}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
