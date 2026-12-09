"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Send } from "lucide-react";
import MediaUploader, { UploadedMedia } from "./MediaUploader";
import MapPicker, { LocationValue } from "./MapPicker";
import TimePicker, { datetimeLocalToIso } from "./TimePicker";

// 发布表单: 文字 + 媒体(OSS 直传) + 位置 + 可选自定义时间 -> POST /api/posts
export default function PublishForm() {
  const router = useRouter();
  const [content, setContent] = useState("");
  const [media, setMedia] = useState<UploadedMedia[]>([]);
  const [loc, setLoc] = useState<LocationValue>({});
  const [customTime, setCustomTime] = useState(false);
  const [timeValue, setTimeValue] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const canSubmit = useMemo(
    () => Boolean(content.trim() || media.length > 0) && !submitting,
    [content, media.length, submitting]
  );

  const charCount = content.length;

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
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: content.trim(),
          location: loc.address,
          lat: loc.lat,
          lng: loc.lng,
          placeQuery: loc.placeQuery,
          createdAt,
          media: media.map((m, i) => ({
            type: m.type,
            url: m.url,
            thumbUrl: m.thumbUrl,
            sortOrder: i,
          })),
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "发布失败");
      }
      router.push("/");
      router.refresh();
    } catch (err: any) {
      setError(err.message || "发布出错");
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
      <div className="publish-toolbar">
        <div className="min-w-0">
          <h1 className="text-[17px] font-semibold tracking-tight text-[var(--text)]">
            发表说说
          </h1>
          <p className="mt-0.5 text-xs text-[var(--muted)]">记录这一刻</p>
        </div>
        <button
          type="submit"
          disabled={!canSubmit}
          className="publish-submit inline-flex items-center gap-1.5 disabled:cursor-not-allowed disabled:opacity-45"
        >
          {submitting ? (
            <Loader2 size={15} className="animate-spin" />
          ) : (
            <Send size={15} />
          )}
          {submitting ? "发布中" : "发表"}
        </button>
      </div>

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

      <MediaUploader media={media} onChange={setMedia} />

      <div className="publish-divider" />

      <TimePicker
        custom={customTime}
        value={timeValue}
        onCustomChange={setCustomTime}
        onValueChange={setTimeValue}
      />

      <div className="publish-divider" />

      <MapPicker value={loc} onChange={setLoc} />

      {error && (
        <p className="rounded-xl bg-red-500/10 px-3 py-2 text-sm text-red-500">
          {error}
        </p>
      )}

      <button
        type="submit"
        disabled={!canSubmit}
        className="publish-submit-bar flex w-full items-center justify-center gap-2 py-3 text-[15px] font-semibold disabled:cursor-not-allowed disabled:opacity-45 sm:hidden"
      >
        {submitting ? (
          <Loader2 size={17} className="animate-spin" />
        ) : (
          <Send size={17} />
        )}
        {submitting ? "发布中…" : "发表说说"}
      </button>
    </form>
  );
}
