"use client";

import { useMemo, useState } from "react";
import { Clock, RotateCcw } from "lucide-react";

/** 本地时区 → datetime-local 所需的 YYYY-MM-DDTHH:mm */
export function toDatetimeLocalValue(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** datetime-local 值 → ISO 字符串；无效则 null */
export function datetimeLocalToIso(value: string): string | null {
  if (!value) return null;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return null;
  return d.toISOString();
}

function formatPreview(value: string): string {
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("zh-CN", {
    year: "numeric",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });
}

/**
 * 发布时间选择
 * - 默认「当前时间」: 发布时用服务器此刻
 * - 「自定义」: 系统 datetime 选择器
 */
export default function TimePicker({
  custom,
  value,
  onCustomChange,
  onValueChange,
}: {
  custom: boolean;
  value: string;
  onCustomChange: (custom: boolean) => void;
  onValueChange: (v: string) => void;
}) {
  const [hint, setHint] = useState("");

  const preview = useMemo(
    () => (custom && value ? formatPreview(value) : ""),
    [custom, value]
  );

  function enableCustom() {
    onCustomChange(true);
    if (!value) onValueChange(toDatetimeLocalValue());
    setHint("");
  }

  function useNow() {
    onCustomChange(false);
    onValueChange("");
    setHint("");
  }

  function syncNowIntoPicker() {
    onValueChange(toDatetimeLocalValue());
    setHint("已填入当前时间，仍可再改");
  }

  return (
    <div className="space-y-2.5">
      <div className="flex items-center gap-2 text-sm font-medium text-[var(--text)]">
        <Clock size={16} className="text-[var(--brand)]" />
        发布时间
      </div>

      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={useNow}
          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
            !custom
              ? "border-[var(--brand)] bg-[color-mix(in_srgb,var(--brand)_12%,transparent)] text-[var(--brand)]"
              : "border-[var(--hairline)] text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--text)]"
          }`}
        >
          当前时间
        </button>
        <button
          type="button"
          onClick={enableCustom}
          className={`rounded-full border px-3 py-1.5 text-xs font-medium transition ${
            custom
              ? "border-[var(--brand)] bg-[color-mix(in_srgb,var(--brand)_12%,transparent)] text-[var(--brand)]"
              : "border-[var(--hairline)] text-[var(--muted)] hover:border-[var(--brand)] hover:text-[var(--text)]"
          }`}
        >
          自定义时间
        </button>
      </div>

      {!custom ? (
        <p className="text-xs text-[var(--muted)]">
          默认使用发表时的系统时间，会出现在说说流的日期分组里。
        </p>
      ) : (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="datetime-local"
              className="min-w-0 flex-1 rounded-xl border border-[var(--hairline)] bg-[var(--bg)] px-3 py-2.5 text-sm outline-none transition focus:border-[var(--brand)]"
              value={value}
              onChange={(e) => {
                onValueChange(e.target.value);
                setHint("");
              }}
              max={toDatetimeLocalValue(new Date(Date.now() + 24 * 3600 * 1000))}
            />
            <button
              type="button"
              onClick={syncNowIntoPicker}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-[var(--hairline)] px-2.5 py-2.5 text-xs text-[var(--muted)] transition hover:border-[var(--brand)] hover:text-[var(--text)]"
              title="填入当前时间"
            >
              <RotateCcw size={14} />
              此刻
            </button>
          </div>
          {preview && (
            <p className="text-xs text-[var(--muted)]">
              将显示为：
              <span className="ml-1 font-medium text-[var(--text)]">{preview}</span>
            </p>
          )}
          {hint && <p className="text-xs text-[var(--brand)]">{hint}</p>}
          <p className="text-xs text-[var(--muted)]">
            可补记过去的时刻；不可超过当前 24 小时之后。
          </p>
        </div>
      )}
    </div>
  );
}
