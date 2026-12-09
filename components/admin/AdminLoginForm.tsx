"use client";

import { useState, useRef } from "react";
import { signIn } from "next-auth/react";
import {
  ShieldCheck,
  PenLine,
  BarChart3,
  Users,
  Mail,
  Lock,
  ArrowLeft,
  Loader2,
  Eye,
  EyeOff,
  AlertCircle,
} from "lucide-react";

export default function AdminLoginForm() {
  const [email, setEmail] = useState("moment@qq.com");
  const [password, setPassword] = useState("");
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const rootRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);
  const [glow, setGlow] = useState({ x: 50, y: 40 });
  const [grid, setGrid] = useState({ x: 0, y: 0 });
  const [tilt, setTilt] = useState({ x: 0, y: 0 });

  function onMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = rootRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = ((e.clientX - r.left) / r.width) * 100;
    const y = ((e.clientY - r.top) / r.height) * 100;
    setGlow({ x, y });
    setGrid({ x: (x - 50) * 0.05, y: (y - 50) * 0.05 });
  }
  function onLeave() {
    setGlow({ x: 50, y: 40 });
    setGrid({ x: 0, y: 0 });
  }

  // 卡片 3D 磁吸倾斜（桌面端生效，移动端不灵敏故保留但边框已隐藏）
  function onCardMove(e: React.MouseEvent<HTMLDivElement>) {
    const el = cardRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const px = (e.clientX - r.left) / r.width;
    const py = (e.clientY - r.top) / r.height;
    setTilt({ x: (0.5 - py) * 9, y: (px - 0.5) * 9 });
  }
  function onCardLeave() {
    setTilt({ x: 0, y: 0 });
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await signIn("credentials", {
        email: email.trim(),
        password,
        redirect: false,
      });
      if (res?.error) {
        setError("账号或密码错误，或该账号没有管理权限");
      } else {
        window.location.href = "/admin";
      }
    } catch {
      setError("网络异常，请稍后再试");
    } finally {
      setLoading(false);
    }
  }

  const features = [
    { icon: PenLine, label: "发布说说、图片与视频" },
    { icon: BarChart3, label: "查看访问量与互动数据" },
    { icon: Users, label: "管理账户与发布权限" },
  ];

  return (
    <div
      ref={rootRef}
      onMouseMove={onMove}
      onMouseLeave={onLeave}
      className="relative min-h-[100dvh] overflow-hidden bg-[#060912] text-slate-100"
    >
      {/* ===== 统一背景层 ===== */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-70"
        style={{
          backgroundImage:
            "linear-gradient(rgba(34,211,238,0.08) 1px, transparent 1px), linear-gradient(90deg, rgba(34,211,238,0.08) 1px, transparent 1px)",
          backgroundSize: "46px 46px",
          transform: `translate(${grid.x}px, ${grid.y}px) scale(1.15)`,
          transition: "transform 0.18s ease-out",
        }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 transition-[background] duration-75"
        style={{
          background: `radial-gradient(560px circle at ${glow.x}% ${glow.y}%, rgba(34,211,238,0.16), transparent 60%)`,
        }}
      />
      <div aria-hidden className="tech-scan pointer-events-none" />
      <div
        aria-hidden
        className="tech-float pointer-events-none absolute right-[22%] top-16 h-3 w-3 rounded-full bg-cyan-400"
        style={{ boxShadow: "0 0 18px 4px rgba(34,211,238,0.7)" }}
      />
      <div
        aria-hidden
        className="tech-float pointer-events-none absolute left-[20%] bottom-28 h-2 w-2 rounded-full bg-blue-400"
        style={{
          boxShadow: "0 0 16px 3px rgba(59,130,246,0.7)",
          animationDelay: "1.5s",
        }}
      />

      {/* ===== 内容层 ===== */}
      <div className="relative z-10 grid min-h-[100dvh] grid-cols-1 lg:grid-cols-2">
        {/* 左：品牌叙述（仅桌面）*/}
        <div className="hidden flex-col justify-between px-12 py-14 lg:flex">
          <div className="flex items-center gap-2 tech-fade-in-up">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-cyan-400/40 bg-cyan-400/10">
              <ShieldCheck
                className="h-5 w-5 text-cyan-300"
                style={{ filter: "drop-shadow(0 0 6px rgba(34,211,238,0.9))" }}
              />
            </span>
            <span className="text-lg font-semibold tracking-widest">
              moments
            </span>
            <span className="tech-blink ml-1 font-mono text-xs text-cyan-400">
              _
            </span>
          </div>

          <div>
            <p className="tech-fade-in-up font-mono text-xs tracking-[0.3em] text-cyan-400/80">
              [ ADMIN ACCESS ]
            </p>
            <h1 className="tech-fade-in-up tech-stagger-1 mt-3 text-4xl font-semibold leading-tight text-slate-50">
              管理后台
            </h1>
            <p className="tech-fade-in-up tech-stagger-2 mt-3 max-w-xs text-sm text-slate-400">
              网站主人的专属控制台，集中管理内容、数据与账号权限。
            </p>

            <ul className="mt-8 space-y-4">
              {features.map((f, idx) => (
                <li
                  key={f.label}
                  className={`flex items-center gap-3 text-sm text-slate-300 tech-fade-in-up tech-stagger-${idx + 3}`}
                >
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-cyan-400/30 bg-cyan-400/10 text-cyan-300">
                    <f.icon className="h-4 w-4" />
                  </span>
                  {f.label}
                </li>
              ))}
            </ul>
          </div>

          <p className="tech-fade-in-up tech-stagger-5 font-mono text-[11px] text-slate-500">
            // 仅限网站主人登录 · 数据端到端仅你可见
          </p>
        </div>

        {/* 右：登录卡片（移动优先）*/}
        <div className="flex min-h-[100dvh] flex-col items-center justify-center overflow-y-auto px-4 py-8 lg:min-h-0 lg:px-12">
          {/* 3D 倾斜包装 + 旋转流光边框 */}
          <div
            className="w-full max-w-md lg:max-w-sm"
            style={{ perspective: "1200px" }}
          >
            <div
              ref={cardRef}
              onMouseMove={onCardMove}
              onMouseLeave={onCardLeave}
              className="relative transition-transform duration-200 ease-out will-change-transform lg:my-0"
              style={{
                transform: `rotateX(${tilt.x}deg) rotateY(${tilt.y}deg)`,
                transformStyle: "preserve-3d",
              }}
            >
              {/* 旋转流光边框：仅桌面，避免手机溢出 */}
              <div
                aria-hidden
                className="tech-spin pointer-events-none absolute -inset-0.5 hidden rounded-[20px] opacity-70 blur-[3px] lg:block"
                style={{
                  background:
                    "conic-gradient(from 0deg, #22d3ee, #3b82f6, #a855f7, #22d3ee)",
                }}
              />

              {/* 卡片本体 */}
              <div
                className="relative overflow-hidden rounded-2xl border border-cyan-400/25 bg-[#0a1020]/80 p-5 backdrop-blur-xl lg:p-7"
                style={{
                  boxShadow:
                    "0 0 30px rgba(34,211,238,0.12), inset 0 0 20px rgba(34,211,238,0.05)",
                }}
              >
                {/* 移动端品牌头（收进卡片顶部）*/}
                <div className="mb-5 flex items-center gap-2 lg:hidden">
                  <span className="flex h-7 w-7 items-center justify-center rounded-lg border border-cyan-400/40 bg-cyan-400/10">
                    <ShieldCheck className="h-4 w-4 text-cyan-300" />
                  </span>
                  <span className="text-base font-semibold tracking-widest text-slate-100">
                    moments 控制台
                  </span>
                </div>

                {/* 顶部 ACCESS KEY 芯片 */}
                <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-cyan-400/30 bg-cyan-400/10 px-3 py-1 font-mono text-[11px] tracking-[0.2em] text-cyan-300">
                  <Lock className="h-3 w-3" />
                  ACCESS KEY
                </div>

                <h2 className="text-xl font-semibold text-slate-50 lg:text-2xl">
                  登录管理员账号
                </h2>
                <p className="mt-1 text-sm text-slate-400">
                  请输入网站主人(Owner)的账号与密码
                </p>

                <form
                  onSubmit={onSubmit}
                  className="mt-6 space-y-5 lg:mt-7 lg:space-y-6"
                  noValidate
                >
                  {/* 账号 — 下划线式无框输入 */}
                  <div className="group/field relative">
                    <label htmlFor="email" className="sr-only">
                      管理员账号
                    </label>
                    <Mail className="pointer-events-none absolute left-0 top-2.5 h-4 w-4 text-cyan-400/70 lg:top-3" />
                    <input
                      id="email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="moment@qq.com"
                      autoComplete="username"
                      autoFocus
                      className="w-full border-0 border-b border-white/15 bg-transparent py-2.5 pl-7 pr-2 text-[15px] text-slate-100 outline-none transition-all duration-200 placeholder:text-slate-500 focus:border-cyan-400 focus:shadow-[0_6px_14px_-8px_rgba(34,211,238,0.8)] lg:pl-8 lg:text-base"
                    />
                  </div>

                  {/* 密码 — 下划线式无框输入 */}
                  <div className="group/field relative">
                    <label htmlFor="password" className="sr-only">
                      密码
                    </label>
                    <Lock className="pointer-events-none absolute left-0 top-2.5 h-4 w-4 text-cyan-400/70 lg:top-3" />
                    <input
                      id="password"
                      type={showPw ? "text" : "password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="请输入密码"
                      autoComplete="current-password"
                      className="w-full border-0 border-b border-white/15 bg-transparent py-2.5 pl-7 pr-9 text-[15px] text-slate-100 outline-none transition-all duration-200 placeholder:text-slate-500 focus:border-cyan-400 focus:shadow-[0_6px_14px_-8px_rgba(34,211,238,0.8)] lg:pl-8 lg:pr-10 lg:text-base"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPw((v) => !v)}
                      aria-label={showPw ? "隐藏密码" : "显示密码"}
                      className="absolute right-0 top-1.5 flex h-7 w-7 items-center justify-center rounded-lg text-slate-400 transition-all duration-200 hover:scale-110 hover:text-cyan-300 lg:top-2"
                    >
                      {showPw ? (
                        <EyeOff className="h-4 w-4" />
                      ) : (
                        <Eye className="h-4 w-4" />
                      )}
                    </button>
                  </div>

                  {error && (
                    <p
                      role="alert"
                      className="flex items-center gap-2 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2.5 text-sm text-red-300"
                    >
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    disabled={loading}
                    className="group mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-600 to-blue-700 py-3 text-sm font-medium text-white shadow-lg shadow-cyan-900/20 transition-all duration-200 hover:from-cyan-500 hover:to-blue-600 hover:shadow-[0_0_24px_rgba(34,211,238,0.35)] disabled:cursor-not-allowed disabled:opacity-70 active:scale-[0.99]"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        登录中…
                      </>
                    ) : (
                      <>
                        <ShieldCheck className="h-4 w-4 transition-transform duration-300 group-hover:scale-110" />
                        进入控制台
                      </>
                    )}
                  </button>
                </form>

                <div className="mt-5 lg:mt-6">
                  <a
                    href="/"
                    className="group inline-flex items-center gap-1.5 text-sm text-slate-400 transition-colors duration-200 hover:text-cyan-300"
                  >
                    <ArrowLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-1" />
                    返回公开站点
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
