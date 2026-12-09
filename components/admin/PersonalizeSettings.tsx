"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { Check, Save, AlertTriangle } from "lucide-react";
import { THEMES } from "@/lib/themes";

type DialogState =
  | { kind: "success"; message: string }
  | { kind: "error"; message: string }
  | null;

// 个性化设置: 主题选择 (氛围型主题, 不只换色)
export default function PersonalizeSettings({
  initialTheme,
}: {
  initialTheme: string;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState(initialTheme);
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState<DialogState>(null);

  async function save() {
    setSaving(true);
    try {
      const res = await fetch("/api/site", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ theme: selected }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || "保存失败");
      }
      // 即时预览: 管理端外壳也跟着变
      document.documentElement.setAttribute("data-theme", selected);
      router.refresh();
      // 弹窗提示成功
      const t = THEMES.find((x) => x.key === selected);
      const label = t?.label ?? selected;
      setDialog({
        kind: "success",
        message: `已切换到「${label}」主题。访客刷新公开站点后即可看到新主题。`,
      });
    } catch (err: any) {
      setDialog({ kind: "error", message: err.message || "保存出错" });
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 gap-3">
        {THEMES.map((t) => {
          const active = selected === t.key;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => {
                setSelected(t.key);
                document.documentElement.setAttribute("data-theme", t.key);
              }}
              className={`admin-panel overflow-hidden p-0 text-left transition ${
                active ? "ring-2 ring-[var(--brand)] ring-offset-2 ring-offset-[var(--bg)]" : ""
              }`}
            >
              <div
                className="theme-preview-swatch relative h-20 w-full sm:h-24"
                data-preview={t.key}
                style={{ background: t.swatch }}
              >
                <div className="theme-preview-card absolute bottom-2 left-2 right-8 rounded-lg bg-white/90 px-2.5 py-1.5 shadow-md backdrop-blur-sm sm:bottom-3 sm:left-3 sm:right-10 sm:px-3 sm:py-2">
                  <div className="h-1.5 w-14 rounded-full bg-black/15 sm:h-2 sm:w-16" />
                  <div className="mt-1 h-1 w-20 rounded-full bg-black/10 sm:mt-1.5 sm:h-1.5 sm:w-24" />
                </div>
                {/* 水墨主题：红色朱砂印点缀 */}
                {t.key === "ink" && (
                  <span
                    className="absolute right-3 top-3 h-3 w-3 rounded-sm opacity-90"
                    style={{ background: "#b33a2b" }}
                  />
                )}
                {t.key === "midnight" && (
                  <>
                    {/* 右上角: 小月亮 */}
                    <span
                      aria-hidden
                      className="absolute right-3 top-3 h-3 w-3 rounded-full"
                      style={{
                        background:
                          "radial-gradient(circle at 30% 30%, #fff8e1 0%, #ffd084 45%, transparent 95%)",
                        boxShadow: "0 0 9px rgba(255,208,132,.78)",
                      }}
                    />
                    {/* 左下角: 灯塔光晕 */}
                    <span
                      aria-hidden
                      className="absolute bottom-3 left-3 h-2.5 w-2.5 rounded-full"
                      style={{
                        background:
                          "radial-gradient(circle, #ffe0a0 0%, #ffb860 40%, transparent 85%)",
                        boxShadow: "0 0 10px rgba(255,184,96,.9)",
                      }}
                    />
                  </>
                )}
                {t.key === "neon" && (
                  <>
                    {/* HUD 直角: 4 个角落用 L 形描边代表 corner brackets */}
                    <span
                      aria-hidden
                      className="absolute inset-0"
                      style={{
                        background:
                          // 左上
                          "linear-gradient(90deg, #00fff5 0 10px, transparent 10px) top left / 10px 1.5px no-repeat, " +
                          "linear-gradient(0deg, #00fff5 0 10px, transparent 10px) top left / 1.5px 10px no-repeat, " +
                          // 右上
                          "linear-gradient(-90deg, #00fff5 0 10px, transparent 10px) top right / 10px 1.5px no-repeat, " +
                          "linear-gradient(0deg, #00fff5 0 10px, transparent 10px) top right / 1.5px 10px no-repeat, " +
                          // 左下
                          "linear-gradient(90deg, #00fff5 0 10px, transparent 10px) bottom left / 10px 1.5px no-repeat, " +
                          "linear-gradient(0deg, #00fff5 0 10px, transparent 10px) bottom left / 1.5px 10px no-repeat, " +
                          // 右下 magenta
                          "linear-gradient(-90deg, #ff2a6d 0 10px, transparent 10px) bottom right / 10px 1.5px no-repeat, " +
                          "linear-gradient(0deg, #ff2a6d 0 10px, transparent 10px) bottom right / 1.5px 10px no-repeat",
                        filter: "drop-shadow(0 0 3px rgba(0,255,245,.7))",
                        opacity: 0.9,
                      }}
                    />
                  </>
                )}
              </div>
              <div className="flex items-start justify-between gap-1.5 p-3 sm:p-3.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[14px] font-semibold sm:text-[15px]">{t.label}</span>
                    <span className="rounded-full bg-[var(--surface-2)] px-1.5 py-0.5 text-[10px] text-[var(--muted)] sm:px-2">
                      {t.mood}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] leading-relaxed text-[var(--muted)] sm:mt-1 sm:text-xs">
                    {t.desc}
                  </p>
                </div>
                {active && (
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--brand)] text-white sm:h-6 sm:w-6">
                    <Check size={13} />
                  </span>
                )}
              </div>
            </button>
          );
        })}
      </div>

      <button
        type="button"
        onClick={save}
        disabled={saving || selected === initialTheme}
        className="admin-primary-btn flex w-full disabled:cursor-not-allowed disabled:opacity-45"
      >
        <Save size={17} />
        {saving ? "保存中…" : selected === initialTheme ? "当前已是该主题" : "保存主题"}
      </button>

      <p className="text-sm leading-relaxed text-[var(--muted)]">
        点击即可预览整站氛围（背景纹理、卡片形态、字体气质都会变）。确认后点保存，访客也会看到同一套主题。
      </p>

      {/* 保存结果弹窗 */}
      {dialog && (
        <ResultDialog dialog={dialog} onClose={() => setDialog(null)} />
      )}
    </div>
  );
}

/* ---------- 结果弹窗 ---------- */

function ResultDialog({
  dialog,
  onClose,
}: {
  dialog: { kind: "success"; message: string } | { kind: "error"; message: string };
  onClose: () => void;
}) {
  const isSuccess = dialog.kind === "success";

  // 锁定背景滚动
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  // ESC 关闭
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      {/* 背景 */}
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-sm animate-[fadeIn_0.15s_ease]"
        onClick={onClose}
      />
      {/* 弹窗主体 */}
      <div className="admin-panel relative w-full max-w-sm space-y-4 p-6 animate-[modalIn_0.2s_ease]">
        <div className="flex flex-col items-center gap-3 text-center">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-full ${
              isSuccess
                ? "bg-emerald-500/15 text-emerald-500"
                : "bg-red-500/15 text-red-500"
            }`}
          >
            {isSuccess ? <Check size={24} /> : <AlertTriangle size={24} />}
          </div>
          <h3 className="text-[15px] font-semibold text-[var(--text)]">
            {isSuccess ? "设置保存成功" : "设置保存失败"}
          </h3>
          <p className="text-sm leading-relaxed text-[var(--muted)]">
            {dialog.message}
          </p>
        </div>
        <div className="flex justify-center pt-1">
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl bg-[var(--brand)] px-6 py-2 text-xs font-medium text-white shadow-sm transition hover:brightness-110"
          >
            好的
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
}
