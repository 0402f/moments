import Link from "next/link";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import {
  ChevronRight,
  LayoutDashboard,
  LogIn,
  PenLine,
  Shield,
  Sparkles,
} from "lucide-react";
import SignOutButton from "@/components/SignOutButton";
import EditProfileForm from "@/components/me/EditProfileForm";

// 我的 · 个人中心 (桌面/移动共用)
export default async function MePage() {
  const session = await auth();
  const u = session?.user as any;
  if (!u?.id) {
    return (
      <div className="me-page">
        <section className="me-hero me-hero-guest">
          <div className="me-avatar-ring">
            <div className="me-avatar-fallback text-2xl">?</div>
          </div>
          <h1 className="mt-4 text-[22px] font-semibold tracking-tight">
            尚未登录
          </h1>
          <p className="mt-1.5 max-w-xs text-sm leading-relaxed text-[var(--muted)]">
            登录后可以点赞、评论，有权限时还能发表说说。
          </p>
          <Link href="/login" className="me-primary-btn mt-6 inline-flex">
            <LogIn size={16} />
            去登录
          </Link>
        </section>
      </div>
    );
  }

  const dbUser = await prisma.user.findUnique({
    where: { id: u.id },
    select: {
      name: true,
      avatar: true,
      email: true,
      role: true,
      canPublish: true,
      createdAt: true,
      _count: {
        select: { posts: true, likes: true, comments: true },
      },
    },
  });

  const name = dbUser?.name || u.email?.split("@")[0] || "未命名";
  const avatar = dbUser?.avatar || null;
  const email = dbUser?.email || "";
  const isOwner = dbUser?.role === "owner";
  const canPublish = isOwner || dbUser?.canPublish === true;
  const letter = name.slice(0, 1).toUpperCase();
  const posts = dbUser?._count.posts ?? 0;
  const likes = dbUser?._count.likes ?? 0;
  const comments = dbUser?._count.comments ?? 0;
  const joined = dbUser?.createdAt
    ? new Date(dbUser.createdAt).toLocaleDateString("zh-CN", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : null;

  return (
    <div className="me-page space-y-4">
      {/* 资料头部 */}
      <section className="me-hero">
        <div className="flex items-start gap-4">
          <div className="me-avatar-ring shrink-0">
            {avatar ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={avatar} alt="" className="me-avatar-img" />
            ) : (
              <div className="me-avatar-fallback text-2xl">{letter}</div>
            )}
          </div>
          <div className="min-w-0 flex-1 pt-1">
            <h1 className="truncate text-[22px] font-semibold tracking-tight text-[var(--text)]">
              {name}
            </h1>
            <p className="mt-1 truncate text-sm text-[var(--muted)]">{email}</p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <span className="me-chip">
                {isOwner ? (
                  <>
                    <Shield size={12} />
                    管理员
                  </>
                ) : (
                  <>
                    <Sparkles size={12} />
                    访客
                  </>
                )}
              </span>
              <span
                className={`me-chip ${
                  canPublish ? "me-chip-brand" : ""
                }`}
              >
                {canPublish ? "可发说说" : "仅可点赞/评论"}
              </span>
            </div>
          </div>
        </div>

        <div className="me-stats mt-5">
          <div className="me-stat">
            <div className="me-stat-num">{posts}</div>
            <div className="me-stat-label">说说</div>
          </div>
          <div className="me-stat-divider" />
          <div className="me-stat">
            <div className="me-stat-num">{likes}</div>
            <div className="me-stat-label">点赞</div>
          </div>
          <div className="me-stat-divider" />
          <div className="me-stat">
            <div className="me-stat-num">{comments}</div>
            <div className="me-stat-label">评论</div>
          </div>
        </div>

        {joined && (
          <p className="mt-4 text-center text-[11px] text-[var(--muted)]">
            加入于 {joined}
          </p>
        )}
      </section>

      {/* 快捷入口 */}
      <section className="me-panel overflow-hidden p-0">
        {canPublish && (
          <Link href="/publish" className="me-row">
            <span className="me-row-icon me-row-icon-brand">
              <PenLine size={17} />
            </span>
            <span className="me-row-body">
              <span className="me-row-title">发表说说</span>
              <span className="me-row-desc">记录这一刻</span>
            </span>
            <ChevronRight size={16} className="text-[var(--muted)]" />
          </Link>
        )}
        {canPublish && (
          <Link href="/admin" className="me-row">
            <span className="me-row-icon">
              <LayoutDashboard size={17} />
            </span>
            <span className="me-row-body">
              <span className="me-row-title">管理后台</span>
              <span className="me-row-desc">数据看板与站点设置</span>
            </span>
            <ChevronRight size={16} className="text-[var(--muted)]" />
          </Link>
        )}
        {!canPublish && (
          <div className="px-4 py-3.5 text-sm text-[var(--muted)]">
            当前账号暂无发布权限，可浏览、点赞与评论。
          </div>
        )}
      </section>

      {/* 编辑资料 */}
      <EditProfileForm name={name} avatar={avatar} />

      <SignOutButton />
    </div>
  );
}
