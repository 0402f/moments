"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save } from "lucide-react";
import MediaUploader, { UploadedMedia } from "@/components/publish/MediaUploader";
import MapPicker, { LocationValue } from "@/components/publish/MapPicker";
import TimePicker, {
  datetimeLocalToIso,
  toDatetimeLocalValue,
} from "@/components/publish/TimePicker";

export interface EditPostData {
  id: string;
  content: string;
  location: string | null;
  lat: number | null;
  lng: number | null;
  createdAt: string; // ISO
  media: UploadedMedia[];
}

// 编辑说说: 复刻 /publish 界面，回显已有内容/媒体/位置/时间
// 可见性请在管理列表的「隐藏/显示」按钮中切换
export default function EditPostForm({ initial }: { initial: EditPostData }) {
  const router = useRouter();
  const [content, setContent] = useState(initial.content);
  const [media, setMedia] = useState<UploadedMedia[]>(initial.media);
  // 位置回显：有经纬度按 gps，否则按地区文本
  const [loc, setLoc] = useState<LocationValue>(() => {
    if (initial.lat != null && initial.lng != null) {
      return {
        address: initial.location ?? undefined,
        lat: initial.lat,
        lng: initial.lng,
        source: "gps",
        placeQuery: initial.location ?? undefined,
      };
    }
    if (initial.location) {
      return {
        address: initial.location,
        source: "place",
        placeQuery: initial.location,
      };
    }
    return {};
  });
  // 发布时间: 默认沿用原发布时间（本地化），用户可改为当前时间或自定义
  const [customTime, setCustomTime] = useState(false);
  const [timeValue, setTimeValue] = useState(
    toDatetimeLocalValue(new Date(initial.createdAt))
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const charCount = content.length;
  const canSubmit = useMemo(
    () => Boolean(content.trim() || media.length > 0) && !submitting,
    [content, media.length, submitting]
  );

  async function submit() {
    if (!content.trim() && media.length === 0) {
      setError("写点什么，或加一张图吧");
      return;
    }
    let createdAt: string | undefined;
    if (customTime) {
      const iso = datetimeLocalToIso(timeValue);
      if (!iso) {
        setError("请选择有效的发布时间");
        return;
      }
      createdAt = iso;
    }
    setSubmitting(true);
    setError("");
    try {
      const payload: Record<string, any> = {
        content: content.trim(),
        // 可见性走列表页的「隐藏/显示」按钮
        // 清除位置：传 null；否则传当前值
        location: loc.address ?? null,
        lat: loc.lat ?? null,
        lng: loc.lng ?? null,
        media: media.map((m, i) => ({
          id: m.id,
          type: m.type,
          url: m.url,
          thumbUrl: m.thumbUrl,
          sortOrder: m.sortOrder ?? i,
        })),
      };
      if (createdAt) payload.createdAt = createdAt;

      const res = await fetch(`/api/admin/posts/${initial.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "保存失败");
      }
      router.push("/admin/posts");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "保存出错");
      setSubmitting(false);
    }
  }

  return (
    <form
      className="publish-sheet"
      onSubmit={(e) => {
        e.preventDefault();
        submit();
      }}
    >
      {/* 顶部工具条 */}
      <div className="publish-toolbar">
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-[17px] font-semibold tracking-tight text-[var(--text)]">
            编辑说说
          </h1>
          <p className="mt-0.5 hidden truncate text-xs text-[var(--muted)] sm:block">
            复刻发布页布局，所有字段已回显，可任意修改
          </p>
        </div>
        <button
          type="submit"
          disabled={!canSubmit}
          className="publish-submit inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap disabled:cursor-not-allowed disabled:opacity-45"
        >
          {submitting ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Save size={15} />
          )}
          {submitting ? "保存中" : "保存"}
        </button>
      </div>

      {/* 文字 */}
      <div className="publish-composer">
        <textarea
          className="publish-textarea"
          rows={6}
          placeholder="这一刻，想说点什么…"
          value={content}
          onChange={(e) => setContent(e.target.value)}
          maxLength={2000}
        />
        <div className="mt-1 flex justify-end">
          <span
            className={`text-[11px] tabular-nums ${
              charCount > 1800 ? "text-[var(--brand)]" : "text-[var(--muted)]"
            }`}
          >
            {charCount}/2000
          </span>
        </div>
      </div>

      <div className="publish-divider" />

      {/* 媒体（图片/视频回显，可移除/新增） */}
      <MediaUploader media={media} onChange={setMedia} />

      <div className="publish-divider" />

      {/* 发布时间（默认沿用，可改为当前或自定义） */}
      <TimePicker
        custom={customTime}
        value={timeValue}
        onCustomChange={setCustomTime}
        onValueChange={setTimeValue}
      />

      <div className="publish-divider" />

      {/* 位置 */}
      <MapPicker value={loc} onChange={setLoc} />

      {error && (
        <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-500">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={!canSubmit}
        className="publish-submit-bar flex w-full items-center justify-center gap-2 whitespace-nowrap py-3 text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-45 sm:hidden"
      >
        {submitting ? (
          <Loader2 size={17} className="animate-spin" />
        ) : (
          <Save size={17} />
        )}
        {submitting ? "保存中…" : "保存修改"}
      </button>
    </form>
  );
}