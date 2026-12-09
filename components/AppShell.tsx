"use client";

import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";
import { useSession } from "next-auth/react";
import { PenLine, ArrowLeft } from "lucide-react";
import { Solar } from "lunar-javascript";
import { useLoginModal } from "@/components/auth/LoginModalProvider";

// 移动优先外壳 (朋友圈风):
// - 顶栏只保留站点名 + 登录状态, 不再有地图/管理后台/底部 Tab
// - 详情页(/post/[id]): 左上角悬浮返回按钮
// - 首页滚动位置记忆, 详情页返回后恢复
// - 有发布权限的用户: 右下角悬浮「发布」按钮, 无权限不显示
export default function AppShell({ children }: { children: React.ReactNode }) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const router = useRouter();

  const user = session?.user as any;
  const canPublish = !!user?.canPublish;
  const loggedIn = status === "authenticated";
  const { openLogin } = useLoginModal();

  // 实时日期: 与系统时间同步, 每分钟刷新(跨天自动更新)
  const [now, setNow] = useState<Date>(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(timer);
  }, []);

  // 首页滚动位置记忆: 回到首页时恢复, 滚动时实时保存
  useEffect(() => {
    if (pathname !== "/") return;
    const saved = sessionStorage.getItem("home-scroll");
    if (saved) {
      const y = parseInt(saved, 10) || 0;
      const t = setTimeout(() => window.scrollTo(0, y), 60);
      return () => clearTimeout(t);
    }
  }, [pathname]);

  useEffect(() => {
    if (pathname !== "/") return;
    const onScroll = () => {
      try {
        sessionStorage.setItem("home-scroll", String(window.scrollY));
      } catch {}
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [pathname]);

  // 鉴权屏(公开登录 / 管理登录入口)与管理后台(/admin)不渲染公开导航:
  const isAuthScreen = pathname === "/login" || pathname === "/moment";
  const isAdmin = pathname.startsWith("/admin");
  if (isAuthScreen || isAdmin) {
    return <div className="min-h-screen">{children}</div>;
  }

  const isPostDetail = pathname.startsWith("/post/");
  const showBack =
    isPostDetail || pathname === "/me" || pathname === "/publish";
  const name = user?.name || user?.email || "我";
  const letter = name.slice(0, 1).toUpperCase();

  // 公历 + 星期 + 农历 (与系统时间同步)
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  const week = ["日", "一", "二", "三", "四", "五", "六"][now.getDay()];
  const lunar = Solar.fromDate(now).getLunar();
  const lunarStr = `${lunar.getMonthInChinese()}月${lunar.getDayInChinese()}`;
  const dateFull = `${y}-${m}-${d} 星期${week} 农历${lunarStr}`;
  const dateShort = `${m}-${d} 周${week} ${lunarStr}`;

  return (
    <div className="min-h-screen">
      {/* 顶栏: 站点名 + 实时日期 + 登录状态 */}
      <header className="sticky top-0 z-20 border-b border-[var(--hairline)] bg-[var(--card)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-2xl items-center justify-between px-4 py-3">
          <div className="flex min-w-0 items-center gap-2.5">
            <Link href="/" className="shrink-0 text-lg font-semibold">
              <span className="title-char">此</span>
              <span className="title-char title-char-2">刻</span>
            </Link>
            <span className="hidden truncate text-xs text-[var(--muted)] sm:inline">
              {dateFull}
            </span>
            <span className="truncate text-xs text-[var(--muted)] sm:hidden">
              {dateShort}
            </span>
          </div>

          <div className="flex items-center gap-3">
            {loggedIn ? (
              <Link href="/me" className="flex items-center gap-2">
                {user?.image ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={user.image}
                    alt=""
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[var(--brand)] to-[var(--brand-2)] text-sm font-semibold text-white">
                    {letter}
                  </span>
                )}
                <span className="hidden text-sm font-medium sm:inline">
                  {name}
                </span>
              </Link>
            ) : (
              <button
                onClick={openLogin}
                className="text-sm font-medium text-[var(--brand)]"
              >
                登录
              </button>
            )}
          </div>
        </div>
      </header>

      {/* 详情页 / 个人中心 / 发布页 左上角悬浮返回按钮 */}
      {showBack && (
        <button
          onClick={() => {
            if (pathname === "/publish" && window.history.length > 1) {
              router.back();
              return;
            }
            router.push("/");
          }}
          aria-label="返回"
          className="fixed left-3 top-[60px] z-30 flex h-9 items-center gap-1 rounded-full border border-[var(--hairline)] bg-[var(--card)]/85 px-3 text-sm font-medium text-[var(--text)] shadow-md backdrop-blur-md transition hover:bg-[var(--card)] md:left-4 md:top-[72px] md:h-10"
        >
          <ArrowLeft size={18} />
          <span>返回</span>
        </button>
      )}

      {/* 内容区: 手机全宽, 桌面居中; 详情页/个人中心预留顶部空间给返回按钮, 左右不挤压 */}
      <main
        className={`mx-auto w-full max-w-2xl px-3 pb-36 md:px-4 md:pb-10 ${
          showBack ? "pt-14 md:pt-20" : "pt-3 md:pt-5"
        }`}
      >
        {children}
      </main>

      {/* 发布悬浮按钮 (有发布权限才显示, 右下角, 动态毛玻璃) */}
      {canPublish && pathname !== "/publish" && (
        <Link
          href="/publish"
          aria-label="发布说说"
          className="fab-glass fixed bottom-6 right-4 z-30 h-14 w-14 md:bottom-8 md:right-8"
        >
          <PenLine size={22} className="drop-shadow" />
        </Link>
      )}
    </div>
  );
}
