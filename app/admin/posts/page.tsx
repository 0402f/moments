import { requireOwner } from "@/lib/auth";
import prisma from "@/lib/db";
import PostsOverview from "@/components/admin/PostsOverview";

// Owner 专属 · 说说管理
export default async function PostsPage() {
  const admin = await requireOwner();
  if (!admin) return <p className="text-[var(--muted)]">无权限：仅管理员可访问说说管理。</p>;

  // 首屏数据 + 统计
  const [posts, total, hiddenCount, likeCount, commentCount] =
    await Promise.all([
      prisma.post.findMany({
        orderBy: { createdAt: "desc" },
        take: 20,
        include: {
          author: { select: { id: true, name: true, avatar: true } },
          media: { orderBy: { sortOrder: "asc" }, take: 9 },
          _count: { select: { likes: true, comments: true } },
        },
      }),
      prisma.post.count(),
      prisma.post.count({ where: { visible: false } }),
      prisma.like.count(),
      prisma.comment.count(),
    ]);

  const initialData = {
    posts: posts.map((p) => ({
      id: p.id,
      content: p.content,
      type: p.type,
      location: p.location,
      weather: p.weather,
      visible: p.visible,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      author: p.author,
      media: p.media,
      counts: { likes: p._count.likes, comments: p._count.comments },
    })),
    total,
    page: 1,
    size: 20,
    pages: Math.ceil(total / 20),
  };

  return (
    <PostsOverview
      initialData={initialData}
      initialStats={{ total, hiddenCount, likeCount, commentCount }}
    />
  );
}
