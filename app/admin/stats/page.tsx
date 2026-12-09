import { requireOwner } from "@/lib/auth";
import prisma from "@/lib/db";
import StatsCharts from "@/components/charts/StatsCharts";

// Owner 专属 · 数据看板
export default async function StatsPage() {
  const owner = await requireOwner();
  if (!owner) return <p className="text-[var(--muted)]">无权限：仅作者可访问数据看板。</p>;

  const [postsTotal, likesTotal, commentsTotal] = await Promise.all([
    prisma.post.count(),
    prisma.like.count(),
    prisma.comment.count(),
  ]);

  const since = new Date(Date.now() - 14 * 24 * 3600 * 1000);
  const [posts, likes, comments] = await Promise.all([
    prisma.post.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.like.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    prisma.comment.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
  ]);

  const days: string[] = [];
  const postsSeries: number[] = [];
  const likesSeries: number[] = [];
  const commentsSeries: number[] = [];
  const buckets = new Map<string, { p: number; l: number; c: number }>();
  for (let i = 13; i >= 0; i--) {
    const d = new Date(Date.now() - i * 24 * 3600 * 1000);
    const key = `${d.getMonth() + 1}/${d.getDate()}`;
    days.push(key);
    buckets.set(key, { p: 0, l: 0, c: 0 });
  }
  const keyOf = (d: Date) => `${d.getMonth() + 1}/${d.getDate()}`;
  posts.forEach((x) => { const k = keyOf(new Date(x.createdAt)); if (buckets.has(k)) buckets.get(k)!.p++; });
  likes.forEach((x) => { const k = keyOf(new Date(x.createdAt)); if (buckets.has(k)) buckets.get(k)!.l++; });
  comments.forEach((x) => { const k = keyOf(new Date(x.createdAt)); if (buckets.has(k)) buckets.get(k)!.c++; });
  days.forEach((k) => {
    postsSeries.push(buckets.get(k)!.p);
    likesSeries.push(buckets.get(k)!.l);
    commentsSeries.push(buckets.get(k)!.c);
  });

  const topPosts = await prisma.post.findMany({
    orderBy: { likes: { _count: "desc" } },
    take: 5,
    include: { _count: { select: { likes: true, comments: true } } },
  });

  return (
    <div className="space-y-5 admin-fade-up">
      <header className="admin-page-head">
        <h1>数据看板</h1>
        <p>站点的互动概况与热门内容。</p>
      </header>
      <StatsCharts
        totals={{ posts: postsTotal, likes: likesTotal, comments: commentsTotal }}
        days={days}
        postsSeries={postsSeries}
        likesSeries={likesSeries}
        commentsSeries={commentsSeries}
        topPosts={topPosts.map((p) => ({
          content: (p.content || "（仅媒体）").slice(0, 16),
          likes: p._count.likes,
          comments: p._count.comments,
        }))}
      />
    </div>
  );
}
