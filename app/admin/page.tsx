import Link from "next/link";
import { requireCanPublish } from "@/lib/auth";
import prisma from "@/lib/db";
import { getRuntimeConfig, isOssConfigured } from "@/lib/runtimeConfig";
import {
  PenLine,
  BarChart3,
  Users,
  Image as ImageIcon,
  ChevronRight,
  MessageCircle,
  Heart,
  FileText,
  Palette,
  UserRound,
  Shield,
  Settings2,
  CloudUpload,
} from "lucide-react";

// 管理后台 · 控制台首页
export default async function AdminHome() {
  const me = await requireCanPublish();
  if (!me) {
    return (
      <div className="admin-panel p-6 text-center">
        <p className="text-[var(--muted)]">
          无权限：你的账户暂未获得发布权限，无法进入管理后台。
        </p>
        <Link href="/" className="mt-4 inline-block text-sm text-[var(--brand)]">
          返回站点
        </Link>
      </div>
    );
  }

  const isOwner = me.role === "owner";
  const profile = await prisma.user.findUnique({
    where: { id: me.id },
    select: { name: true, avatar: true, email: true },
  });

  let posts = 0;
  let likes = 0;
  let comments = 0;
  if (isOwner) {
    [posts, likes, comments] = await Promise.all([
      prisma.post.count(),
      prisma.like.count(),
      prisma.comment.count(),
    ]);
  } else {
    posts = await prisma.post.count({ where: { authorId: me.id } });
  }

  const greetingName = profile?.name || "网站主人";
  const letter = greetingName.slice(0, 1).toUpperCase();
  const dateLabel = new Date().toLocaleDateString("zh-CN", {
    month: "long",
    day: "numeric",
    weekday: "long",
  });

  // OSS 未配置时给管理员显示引导横幅 (邮箱/天气未配置时不影响浏览)
  let ossSetupNeeded = false;
  if (isOwner) {
    const cfg = await getRuntimeConfig();
    ossSetupNeeded = !isOssConfigured(cfg.oss);
  }

  const stats = [
    { label: "说说", value: posts, icon: FileText },
    { label: "点赞", value: likes, icon: Heart },
    { label: "评论", value: comments, icon: MessageCircle },
  ];

  const actions: Array<{
    href: string;
    title: string;
    desc: string;
    icon: typeof PenLine;
    primary?: boolean;
  }> = [
    ...(isOwner
      ? [
          {
            href: "/admin/stats",
            title: "数据看板",
            desc: "近 14 天互动趋势与热门内容",
            icon: BarChart3,
          },
          {
            href: "/admin/users",
            title: "账户管理",
            desc: "查看访客并分配发布权限",
            icon: Users,
          },
          {
            href: "/admin/profile",
            title: "站点资料",
            desc: "头像、昵称与首页封面",
            icon: UserRound,
          },
          {
            href: "/admin/personalize",
            title: "主题外观",
            desc: "切换公开站点的视觉主题",
            icon: Palette,
          },
          {
            href: "/admin/settings",
            title: "系统配置",
            desc: "OSS、邮箱验证码与天气 API",
            icon: Settings2,
          },
        ]
      : []),
    {
      href: "/publish",
      title: "发表说说",
      desc: "去客户端发布新内容",
      icon: PenLine,
      primary: true,
    },
    {
      href: "/",
      title: "查看站点",
      desc: "回到公开说说首页",
      icon: ImageIcon,
    },
  ];

  return (
    <div className="space-y-5 admin-fade-up">
      {/* OSS 未配置引导 (仅管理员可见, 配置完成后自动消失) */}
      {ossSetupNeeded && (
        <section className="admin-setup-banner">
          <div className="flex items-start gap-3.5">
            <span className="admin-setup-banner-icon">
              <CloudUpload size={20} />
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-[15px] font-semibold text-[var(--text)]">
                  先配置阿里云 OSS（媒体存储）
                </h2>
                <span className="admin-setup-banner-chip">部署必做</span>
              </div>
              <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
                检测到 OSS 尚未配置，目前无法上传图片和视频。
                邮箱验证码与天气服务可在「系统配置」中按需填写，未配置时验证码不会真实发送。
              </p>
              <ol className="mt-2.5 space-y-1 text-xs leading-relaxed text-[var(--muted)]">
                <li>1. 开通阿里云 OSS，创建 Bucket（读写权限选「公共读」）</li>
                <li>2. 在 RAM 访问控制创建 AccessKey，记下 ID 与 Secret</li>
                <li>3. 进入「系统配置」填入信息，点「测试 OSS 上传」验证连通</li>
              </ol>
              <div className="mt-3.5 flex flex-wrap items-center gap-2.5">
                <Link
                  href="/admin/settings"
                  className="admin-primary-btn inline-flex items-center gap-1.5"
                >
                  <Settings2 size={15} />
                  去系统配置
                </Link>
                <span className="text-xs text-[var(--muted)]">
                  配置完成后此提示自动消失
                </span>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="admin-hero">
        <div className="flex items-start gap-3.5">
          {profile?.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatar}
              alt=""
              className="h-14 w-14 shrink-0 rounded-2xl object-cover"
            />
          ) : (
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[var(--brand)] to-[var(--brand-2)] text-xl font-bold text-white">
              {letter}
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="text-xs text-[var(--muted)]">{dateLabel}</p>
            <h1 className="mt-0.5 truncate text-[1.4rem] font-semibold tracking-tight">
              欢迎回来，{greetingName}
            </h1>
            <p className="mt-1 flex flex-wrap items-center gap-1.5 text-sm text-[var(--muted)]">
              <span className="admin-chip">
                {isOwner ? (
                  <>
                    <Shield size={11} />
                    管理员
                  </>
                ) : (
                  "可发布账户"
                )}
              </span>
              <span>今天想记录点什么？</span>
            </p>
          </div>
        </div>

        <Link href="/publish" className="admin-primary-btn mt-5 hidden sm:inline-flex">
          <PenLine size={16} />
          写说说
        </Link>
      </section>

      <section className="admin-stats">
        {stats.map((s) => {
          const Icon = s.icon;
          return (
            <div key={s.label} className="admin-stat">
              <div className="admin-stat-icon">
                <Icon size={16} />
              </div>
              <div className="admin-stat-num">{s.value}</div>
              <div className="admin-stat-label">{s.label}</div>
            </div>
          );
        })}
      </section>

      <section>
        <h2 className="mb-2.5 px-0.5 text-sm font-semibold text-[var(--muted)]">
          快捷入口
        </h2>
        <div className="admin-panel overflow-hidden p-0">
          {actions.map((a) => {
            const Icon = a.icon;
            return (
              <Link
                key={a.href}
                href={a.href}
                className="admin-action-row"
              >
                <span
                  className={`admin-action-icon ${
                    a.primary ? "is-primary" : ""
                  }`}
                >
                  <Icon size={17} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-medium text-[var(--text)]">
                    {a.title}
                  </span>
                  <span className="block text-xs text-[var(--muted)]">
                    {a.desc}
                  </span>
                </span>
                <ChevronRight size={16} className="text-[var(--muted)]" />
              </Link>
            );
          })}
        </div>
      </section>

      <section className="admin-panel p-4">
        <h2 className="text-sm font-semibold text-[var(--text)]">小贴士</h2>
        <p className="mt-1.5 text-sm leading-relaxed text-[var(--muted)]">
          公开发布请用「发表说说」；管理员可在「账户管理」里为访客开启发布权限。邮箱验证码、天气与 OSS 等请在「系统配置」中设置。
        </p>
      </section>
    </div>
  );
}
