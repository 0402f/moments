"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import {
  Mail,
  KeyRound,
  Check,
  AlertTriangle,
  ShieldCheck,
} from "lucide-react";

const RESEND_COOLDOWN = 60; // 重新发送验证码冷却 (秒)

// 账户设置: 通过「邮箱验证码」修改登录密码 (当前已登录用户自己改自己的)
export default function AccountSettings() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [sent, setSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [sending, setSending] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [dialog, setDialog] = useState<
    { kind: "success" | "error"; message: string } | null
  >(null);

  // 取当前登录用户的邮箱 (用于发验证码)
  useEffect(() => {
    fetch("/api/auth/session")
      .then((r) => r.json())
      .then((d) => {
        if (d?.user?.email) setEmail(d.user.email);
      })
      .catch(() => {});
  }, []);

  // 倒计时
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(() => setCountdown((c) => Math.max(0, c - 1)), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  async function onSendCode() {
    if (!email || countdown > 0) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: "change-password" }),
      });
      const d = await res.json().catch(() => ({}));
      if (d.ok) {
        setSent(true);
        setCountdown(RESEND_COOLDOWN);
      } else {
        setError(d.error || "发送失败，请稍后再试");
      }
    } catch {
      setError("网络错误，请稍后再试");
    } finally {
      setSending(false);
    }
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!/^\d{4,6}$/.test(code)) {
      setError("请输入 4-6 位邮箱验证码");
      return;
    }
    if (newPassword.length < 6) {
      setError("新密码至少 6 位");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("两次输入的新密码不一致");
      return;
    }

    setSaving(true);
    try {
      const res = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, newPassword }),
      });
      const d = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(d.error || "修改失败");
      setDialog({
        kind: "success",
        message: "登录密码已更新，下次登录请使用新密码。",
      });
      setCode("");
      setNewPassword("");
      setConfirmPassword("");
      setSent(false);
    } catch (err: any) {
      setDialog({ kind: "error", message: err.message || "修改失败" });
    } finally {
      setSaving(false);
    }
  }

  // 邮箱脱敏展示: 首字符 + *** + @域名
  const maskedEmail = email
    ? `${email[0]}***${email.slice(email.indexOf("@"))}`
    : "加载中…";

  return (
    <div className="space-y-5">
      {error && (
        <p className="rounded-2xl bg-red-500/10 px-4 py-2 text-sm text-red-400">
          {error}
        </p>
      )}

      <div className="dash-card p-5">
        <div className="mb-4 flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[var(--surface-2)] text-[var(--brand)]">
            <KeyRound size={18} />
          </div>
          <div>
            <p className="text-[15px] font-semibold text-[var(--text)]">
              登录密码
            </p>
            <p className="text-xs text-[var(--muted)]">
              通过邮箱验证码验证身份后修改，无需输入当前密码
            </p>
          </div>
        </div>

        <form onSubmit={submit} className="space-y-4">
          {/* 邮箱 (只读, 验证码发送目标) */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--muted)]">
              验证邮箱
            </label>
            <div className="flex items-center gap-2 rounded-2xl border border-[var(--hairline)] bg-[var(--surface-2)]/60 px-4 py-2.5 text-[15px] text-[var(--text)]">
              <Mail size={16} className="shrink-0 text-[var(--muted)]" />
              <span className="truncate">{maskedEmail}</span>
            </div>
            <p className="mt-1.5 text-xs text-[var(--muted)]">
              验证码将发送至该邮箱，请查收后填入下方。
            </p>
          </div>

          {/* 邮箱验证码 + 发送按钮 */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--muted)]">
              邮箱验证码
            </label>
            <div className="flex gap-2">
              <input
                inputMode="numeric"
                maxLength={6}
                className="dash-input min-w-0 flex-1 px-4 py-2.5 text-[15px]"
                value={code}
                onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
                placeholder="6 位验证码"
              />
              <button
                type="button"
                onClick={onSendCode}
                disabled={!email || countdown > 0 || sending}
                className="shrink-0 whitespace-nowrap rounded-xl border border-[var(--brand)] px-3 py-2.5 text-sm text-[var(--brand)] transition hover:bg-[var(--brand)]/5 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {countdown > 0
                  ? `${countdown}s 后重发`
                  : sent
                  ? "重新发送"
                  : "发送验证码"}
              </button>
            </div>
          </div>

          {/* 新密码 */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--muted)]">
              新密码
            </label>
            <input
              type="password"
              autoComplete="new-password"
              className="dash-input w-full px-4 py-2.5 text-[15px]"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="至少 6 位"
            />
          </div>

          {/* 确认新密码 */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-[var(--muted)]">
              确认新密码
            </label>
            <input
              type="password"
              autoComplete="new-password"
              className="dash-input w-full px-4 py-2.5 text-[15px]"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="再次输入新密码"
            />
          </div>

          <div className="flex items-start gap-2 rounded-2xl bg-[var(--surface-2)]/60 px-4 py-3 text-xs leading-relaxed text-[var(--muted)]">
            <ShieldCheck size={15} className="mt-0.5 shrink-0 text-[var(--brand)]" />
            <span>
              密码通过 bcrypt 加密存储，用于「密码登录」。通过邮箱验证修改后不影响邮箱验证码登录方式。
            </span>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="dash-btn dash-btn-primary flex w-full items-center justify-center gap-2 py-3 text-[15px] font-semibold disabled:opacity-50"
          >
            {saving ? "保存中…" : "更新密码"}
          </button>
        </form>
      </div>

      {dialog && <ResultDialog dialog={dialog} onClose={() => setDialog(null)} />}
    </div>
  );
}

/* ---------- 结果弹窗 (复用后台风格) ---------- */

function ResultDialog({
  dialog,
  onClose,
}: {
  dialog: { kind: "success" | "error"; message: string };
  onClose: () => void;
}) {
  const isSuccess = dialog.kind === "success";

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return createPortal(
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/55 backdrop-blur-sm animate-[fadeIn_0.15s_ease]"
        onClick={onClose}
      />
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
            {isSuccess ? "密码修改成功" : "密码修改失败"}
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
