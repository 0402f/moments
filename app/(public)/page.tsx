import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { getSiteProfile } from "@/lib/site";
import { Feather } from "lucide-react";
import CoverVideo from "@/components/feed/CoverVideo";
import FeedTimeline from "@/components/feed/FeedTimeline";
import type { FeedPost } from "@/lib/feedDate";

// 首页每次导航都重新渲染, 保证评论/点赞数实时刷新
export const dynamic = "force-dynamic";

function serializePost(p: any): FeedPost {
  return {
    ...p,
    createdAt:
      p.createdAt instanceof Date
        ? p.createdAt.toISOString()
        : String(p.createdAt),
  };
}

// 首页 · 朋友圈式说说流 (按日分组 + 日期跳转)
export default async function HomePage() {
  let posts: FeedPost[] = [];
  let likedIds: string[] = [];
  let profile = {
    nickname: "此刻",
    slogan: "记录生活的每一刻",
    avatar: null as string | null,
    coverType: "none",
    coverUrl: null as string | null,
    coverThumbUrl: null as string | null,
  };

  try {
    const [p, sp] = await Promise.all([
      prisma.post.findMany({
        where: { visible: true },
        orderBy: { createdAt: "desc" },
        take: 50,
        include: {
          author: { select: { id: true, name: true, avatar: true } },
          media: { orderBy: { sortOrder: "asc" } },
          _count: { select: { likes: true, comments: true } },
        },
      }),
      getSiteProfile(),
    ]);
    posts = p.map(serializePost);
    profile = sp;

    const session = await auth();
    if (session?.user) {
      const likes = await prisma.like.findMany({
        where: {
          userId: (session.user as any).id,
          postId: { in: posts.map((x) => x.id) },
        },
        select: { postId: true },
      });
      likedIds = likes.map((l) => l.postId);
    }
  } catch {
    posts = [];
  }

  return (
    <div>
      {/* 封面区: 约占屏 1/4~1/3, 主人背景(图片/视频) + 头像/昵称 */}
      <section className="relative -mx-3 -mt-3 md:-mx-4 md:-mt-5">
        <div className="relative h-[28vh] min-h-[176px] max-h-[260px] w-full overflow-hidden">
          {profile.coverType === "image" && profile.coverUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.coverUrl}
              alt=""
              className="h-full w-full object-cover"
            />
          ) : profile.coverType === "video" && profile.coverUrl ? (
            <CoverVideo src={profile.coverUrl} />
          ) : (
            <div className="feed-hero h-full w-full" />
          )}
        </div>
        <div className="relative -mt-12 flex items-end gap-3 px-4">
          {profile.avatar ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={profile.avatar}
              alt=""
              className="h-20 w-20 shrink-0 rounded-full border-4 border-[var(--bg)] object-cover shadow-md"
            />
          ) : (
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-full border-4 border-[var(--bg)] bg-[var(--card)] text-[var(--brand)] shadow-md">
              <Feather size={30} strokeWidth={1.8} />
            </div>
          )}
          <div className="pb-2.5">
            <div
              className="text-xl font-bold leading-tight text-white drop-shadow-[0_2px_4px_rgba(0,0,0,0.8)]"
              style={{
                textShadow:
                  "0 1px 3px rgba(0,0,0,0.75), 0 0 8px rgba(0,0,0,0.35)",
              }}
            >
              {profile.nickname || "此刻"}
            </div>
            <div
              className="text-sm text-white/90 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]"
              style={{
                textShadow: "0 1px 2px rgba(0,0,0,0.65)",
              }}
            >
              {profile.slogan || "记录生活的每一刻"}
            </div>
          </div>
        </div>
      </section>

      <FeedTimeline initialPosts={posts} likedIds={likedIds} />
    </div>
  );
}
