"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useState } from "react";
import {
  LayoutDashboard,
  BarChart3,
  Users,
  UserRound,
  Palette,
  Settings2,
  LogOut,
  Home,
  Menu,
  X,
  Sparkles,
  FileText,
  KeyRound,
} from "lucide-react";

const NAV = [
  { href: "/admin", label: "控制台", icon: LayoutDashboard, owner: false },
  { href: "/admin/posts", label: "说说管理", icon: FileText, owner: true },
  { href: "/admin/stats", label: "数据看板", icon: BarChart3, owner: true },
  { href: "/admin/users", label: "账户管理", icon: Users, owner: true },
  { href: "/admin/account", label: "账户设置", icon: KeyRound, owner: false },
  { href: "/admin/profile", label: "站点资料", icon: UserRound, owner: true },
  { href: "/admin/personalize", label: "主题外观", icon: Palette, owner: true },
  { href: "/admin/settings", label: "系统配置", icon: Settings2, owner: true },
] as const;

export default function AdminShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session } = useSession();
  const user = session?.user as any;
  const isOwner = user?.role === "owner";
  const name = user?.name || user?.email || "管理员";
  const letter = String(name).slice(0, 1).toUpperCase();
  const [drawer, setDrawer] = useState(false);

  const navItems = NAV.filter((n) => !n.owner || isOwner);
  const isActive = (href: string) =>
    href === "/admin"
      ? pathname === "/admin"
      : pathname === href || pathname.startsWith(href + "/");
  const current = navItems.find((n) => isActive(n.href))?.label || "控制台";

  const logout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      window.location.href = "/api/auth/signout?callbackUrl=/";
      return;
    }
    window.location.href = "/";
  };

  const Sidebar = (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-5 py-5">
        <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--brand)] to-[var(--brand-2)] text-sm font-bold text-white shadow-sm">
          <Sparkles size={18} />
        </div>
        <div className="min-w-0">
          <div className="truncate text-[15px] font-semibold tracking-tight">
            此刻 · 后台
          </div>
          <div className="truncate text-xs text-[var(--muted)]">{name}</div>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {navItems.map((n) => {
          const active = isActive(n.href);
          const Icon = n.icon;
          return (
            <Link
              key={n.href}
              href={n.href}
              onClick={() => setDrawer(false)}
              className={`admin-nav-item ${active ? "is-active" : ""}`}
            >
              <Icon size={18} strokeWidth={active ? 2.25 : 2} />
              <span>{n.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="space-y-1 border-t border-[var(--hairline)] px-3 py-3">
        <Link
          href="/"
          className="admin-nav-item"
          onClick={() => setDrawer(false)}
        >
          <Home size={18} />
          <span>返回站点</span>
        </Link>
        <button onClick={logout} className="admin-nav-item admin-nav-danger">
          <LogOut size={18} />
          <span>退出登录</span>
        </button>
      </div>
    </div>
  );

  return (
    <div className="admin-scope min-h-screen lg:grid lg:grid-cols-[248px_1fr]">
      <aside className="admin-sidebar hidden lg:sticky lg:top-0 lg:flex lg:h-screen lg:flex-col">
        {Sidebar}
      </aside>

      <header className="admin-topbar sticky top-0 z-30 flex h-14 items-center justify-between px-4 lg:hidden">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setDrawer(true)}
            aria-label="打开菜单"
            className="rounded-xl p-1.5 transition hover:bg-[var(--surface-2)]"
          >
            <Menu size={22} />
          </button>
          <span className="font-semibold tracking-tight">{current}</span>
        </div>
        {user?.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={user.image}
            alt=""
            className="h-8 w-8 rounded-full object-cover"
          />
        ) : (
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand)] to-[var(--brand-2)] text-xs font-bold text-white">
            {letter}
          </div>
        )}
      </header>

      {drawer && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div
            className="absolute inset-0 bg-black/40 backdrop-blur-[2px]"
            onClick={() => setDrawer(false)}
          />
          <div className="admin-drawer absolute inset-y-0 left-0 w-[82%] max-w-[300px] animate-[drawerIn_0.25s_ease]">
            <button
              onClick={() => setDrawer(false)}
              aria-label="关闭菜单"
              className="absolute right-3 top-4 rounded-lg p-1.5 text-[var(--muted)] transition hover:bg-[var(--surface-2)]"
            >
              <X size={20} />
            </button>
            {Sidebar}
          </div>
        </div>
      )}

      <main className="min-w-0 px-4 pb-28 pt-4 lg:px-8 lg:pb-10 lg:pt-7">
        <div className="mx-auto w-full max-w-5xl">{children}</div>
      </main>

      <nav className="admin-tabbar lg:hidden">
        <Link
          href="/admin"
          className={`admin-tab ${pathname === "/admin" ? "is-active" : ""}`}
        >
          <LayoutDashboard size={20} />
          <span>控制台</span>
        </Link>
        {isOwner && (
          <Link
            href="/admin/posts"
            className={`admin-tab ${
              pathname.startsWith("/admin/posts") ? "is-active" : ""
            }`}
          >
            <FileText size={20} />
            <span>说说</span>
          </Link>
        )}
        {isOwner && (
          <Link
            href="/admin/stats"
            className={`admin-tab ${
              pathname.startsWith("/admin/stats") ? "is-active" : ""
            }`}
          >
            <BarChart3 size={20} />
            <span>数据</span>
          </Link>
        )}
        {isOwner && (
          <Link
            href="/admin/users"
            className={`admin-tab ${
              pathname.startsWith("/admin/users") ? "is-active" : ""
            }`}
          >
            <Users size={20} />
            <span>账户</span>
          </Link>
        )}
        <Link href="/" className="admin-tab">
          <Home size={20} />
          <span>站点</span>
        </Link>
      </nav>
    </div>
  );
}
