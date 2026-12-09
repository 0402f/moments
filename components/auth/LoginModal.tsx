"use client";

import { useEffect, useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import { X, Check, CircleAlert } from "lucide-react";

const RESEND_COOLDOWN = 60; // 重新发送验证码冷却时间 (秒)

type Mode = "password" | "code";
type Step = "login" | "setPassword";

// 登录弹窗: 移动端底部弹出(bottom sheet), 桌面居中
// 邮箱验证码登录后若尚未设置密码, 引导补设密码, 之后可用密码登录
export default function LoginModal({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [step, setStep] = useState<Step>("login");
  const [mode, setMode] = useState<Mode>("password");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");
  const [countdown, setCountdown] = useState(0); // 重新发送冷却倒计时 (秒), 0 表示不在冷却

  const validEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email);
  const emailInvalid = email.length > 0 && !validEmail;

  // 倒计时: 每秒减 1, 归零自动停止
  useEffect(() => {
    if (countdown <= 0) return;
    const t = setTimeout(
      () => setCountdown((c) => Math.max(0, c - 1)),
      1000
    );
    return () => clearTimeout(t);
  }, [countdown]);

  async function onSendCode() {
    setError("");
    setInfo("");
    // 邮箱无效直接返回 (按钮已 disabled, 此处为兜底; 实时提示已覆盖校验反馈)
    if (!validEmail) return;
    // 冷却中禁止重复发送
    if (countdown > 0) return;
    try {
      const res = await fetch("/api/auth/send-code", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();
      if (data.ok) {
        setSent(true);
        setInfo(
          data.devCode
            ? `开发模式验证码已生成：${data.devCode}（正式环境会发到邮箱）`
            : "验证码已发送，请查收邮箱（5 分钟内有效）"
        );
        setCountdown(RESEND_COOLDOWN);
      } else {
        setError(data.error || "发送失败，请稍后再试");
      }
    } catch {
      setError("网络错误，请稍后再试");
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const provider = mode === "password" ? "credentials" : "email-code";
    const res = await signIn(provider, {
      email,
      password: mode === "password" ? password : undefined,
      code: mode === "code" ? code : undefined,
      redirect: false,
    });
    if (res?.error) {
      setError(mode === "password" ? "邮箱或密码错误" : "验证码错误或已过期");
      return;
    }
    if (mode === "password") {
      onClose();
      router.refresh();
      return;
    }
    // 邮箱验证码登录成功: 首次(未设密码)则引导设置密码
    try {
      const r = await fetch("/api/auth/set-password");
      const d = await r.json();
      if (d.hasPassword) {
        onClose();
        router.refresh();
      } else {
        setNewPassword("");
        setConfirmPassword("");
        setError("");
        setInfo("");
        setStep("setPassword");
      }
    } catch {
      onClose();
      router.refresh();
    }
  }

  async function submitPassword(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (newPassword.length < 6) {
      setError("密码至少 6 位");
      return;
    }
    if (newPassword !== confirmPassword) {
      setError("两次输入的密码不一致");
      return;
    }
    const res = await fetch("/api/auth/set-password", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ password: newPassword }),
    });
    if (res.ok) {
      onClose();
      router.refresh();
    } else {
      const d = await res.json().catch(() => ({}));
      setError(d.error || "设置失败");
    }
  }

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />
      <div className="relative w-full max-w-md rounded-t-3xl border border-[var(--hairline)] bg-[var(--card)] p-6 pb-[calc(1.5rem+env(safe-area-inset-bottom))] shadow-2xl sm:rounded-3xl sm:pb-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold">
            {step === "login" ? "登录" : "设置密码"}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="关闭"
            className="rounded-full p-1.5 text-[var(--muted)] transition hover:bg-[var(--surface-2)]"
          >
            <X size={20} />
          </button>
        </div>

        {step === "login" ? (
          <>
            <div className="flex rounded-lg bg-[var(--surface-2)] p-1 text-sm">
              <button
                type="button"
                onClick={() => {
                  setMode("password");
                  setError("");
                  setInfo("");
                }}
                className={`flex-1 rounded py-1.5 transition ${
                  mode === "password" ? "bg-[var(--card)] shadow-sm" : ""
                }`}
              >
                密码登录
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("code");
                  setError("");
                  setInfo("");
                }}
                className={`flex-1 rounded py-1.5 transition ${
                  mode === "code" ? "bg-[var(--card)] shadow-sm" : ""
                }`}
              >
                邮箱验证码
              </button>
            </div>

            <form onSubmit={onSubmit} className="mt-4 space-y-3">
              <div>
                <div className="relative">
                  <input
                    className={`w-full rounded-xl border bg-[var(--surface-2)] px-3 py-2.5 pr-10 outline-none transition-colors ${
                      emailInvalid
                        ? "border-red-400 focus:border-red-400"
                        : email.length > 0
                        ? "border-emerald-400 focus:border-emerald-400"
                        : "border-[var(--border)] focus:border-[var(--brand)]"
                    }`}
                    placeholder="邮箱"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    aria-invalid={emailInvalid}
                  />
                  {/* 实时校验图标: 输入中即时显示 ✓ / ⚠ */}
                  {email.length > 0 && (
                    <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2">
                      {validEmail ? (
                        <Check size={16} className="text-emerald-500" />
                      ) : (
                        <CircleAlert size={16} className="text-red-400" />
                      )}
                    </span>
                  )}
                </div>
                {/* 实时校验提示: 边输入边提示, 不等点击发送 */}
                {emailInvalid && (
                  <p className="mt-1.5 text-xs text-red-400">
                    邮箱格式不正确，请检查后重试
                  </p>
                )}
              </div>

              {mode === "password" ? (
                <input
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 outline-none focus:border-[var(--brand)]"
                  placeholder="密码"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              ) : (
                <div className="space-y-2">
                  <div className="flex gap-2">
                    <input
                      className="min-w-0 flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 outline-none focus:border-[var(--brand)]"
                      placeholder="6 位验证码"
                      inputMode="numeric"
                      maxLength={6}
                      value={code}
                      onChange={(e) => setCode(e.target.value)}
                    />
                    <button
                      type="button"
                      onClick={onSendCode}
                      disabled={!validEmail || countdown > 0}
                      className="whitespace-nowrap rounded-xl border border-[var(--brand)] px-3 py-2.5 text-sm text-[var(--brand)] transition hover:bg-[var(--brand)]/5 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {countdown > 0
                        ? `${countdown}s 后重新发送`
                        : sent
                        ? "重新发送"
                        : "发送验证码"}
                    </button>
                  </div>
                  {info && <p className="text-xs text-green-600">{info}</p>}
                </div>
              )}

              {error && <p className="text-sm text-red-500">{error}</p>}

              <button
                type="submit"
                className="w-full rounded-xl bg-[var(--brand)] py-2.5 font-medium text-white transition hover:opacity-90"
              >
                {mode === "password" ? "登录" : "验证码登录"}
              </button>
            </form>

            <p className="mt-3 text-center text-xs text-[var(--muted)]">
              游客用任意邮箱即可注册式登录（仅可点赞 / 评论）
            </p>
          </>
        ) : (
          <>
            <p className="mb-4 text-sm text-[var(--muted)]">
              首次登录，设置一个密码，之后就能用「密码登录」直接登录，无需再收验证码。
            </p>
            <form onSubmit={submitPassword} className="space-y-3">
              <input
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 outline-none focus:border-[var(--brand)]"
                placeholder="设置密码（至少 6 位）"
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
              />
              <input
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2.5 outline-none focus:border-[var(--brand)]"
                placeholder="确认密码"
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
              />
              {error && <p className="text-sm text-red-500">{error}</p>}
              <button
                type="submit"
                className="w-full rounded-xl bg-[var(--brand)] py-2.5 font-medium text-white transition hover:opacity-90"
              >
                设置密码
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  router.refresh();
                }}
                className="w-full py-1 text-center text-sm text-[var(--muted)] hover:text-[var(--text)]"
              >
                暂不设置，先逛逛
              </button>
            </form>
          </>
        )}
      </div>
    </div>
  );
}
