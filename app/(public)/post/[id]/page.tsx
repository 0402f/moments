import { notFound } from "next/navigation";
import prisma from "@/lib/db";
import MediaGallery from "@/components/feed/MediaGallery";
import CommentList from "@/components/comments/CommentList";

// 说说详情 + 评论区
export default async function PostDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const post = await prisma.post
    .findUnique({
      where: { id: params.id },
      include: {
        author: { select: { id: true, name: true, avatar: true } },
        media: { orderBy: { sortOrder: "asc" } },
      },
    })
    .catch(() => null);

  if (!post) notFound();

  // 解析天气快照
  let weather: { text: string; temp: number; emoji?: string; city?: string } | null = null;
  if (post.weather) {
    try {
      const w = JSON.parse(post.weather);
      if (w && typeof w.text === "string") weather = w;
    } catch {
      // ignore
    }
  }

  return (
    <article className="space-y-4">
      <div className="rounded-xl bg-[var(--card)] p-4 shadow-sm">
        <p className="whitespace-pre-wrap">{post.content}</p>
        {((post.location && post.location !== "当前位置") || weather) && (
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-[var(--muted)]">
            {((post.location && post.location !== "当前位置") ||
              weather?.city) && (
              <span>
                📍{" "}
                {(post.location !== "当前位置" && post.location) ||
                  weather?.city}
              </span>
            )}
            {weather && (
              <span>
                {weather.emoji} {weather.text} {weather.temp}°C
              </span>
            )}
          </p>
        )}
        {post.media.length > 0 && <MediaGallery media={post.media} />}
      </div>
      <CommentList postId={post.id} />
    </article>
  );
}
