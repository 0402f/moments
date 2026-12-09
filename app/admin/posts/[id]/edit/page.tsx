import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { requireOwner } from "@/lib/auth";
import prisma from "@/lib/db";
import EditPostForm, { EditPostData } from "@/components/admin/EditPostForm";

export const dynamic = "force-dynamic";

// 说说编辑页: 复刻 /publish 布局，回显已有内容/媒体/位置/时间
export default async function EditPostPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const admin = await requireOwner();
  if (!admin) {
    return (
      <p className="px-2 py-8 text-sm text-[var(--muted)]">
        无权限：仅管理员可编辑说说。
      </p>
    );
  }

  const { id } = await params;
  const post = await prisma.post.findUnique({
    where: { id },
    include: {
      author: { select: { id: true, name: true, avatar: true } },
      media: { orderBy: { sortOrder: "asc" } },
    },
  });

  if (!post) {
    return (
      <div className="mx-auto max-w-md px-2 py-16 text-center">
        <p className="text-lg font-semibold text-[var(--text)]">说说不存在或已被删除</p>
        <Link
          href="/admin/posts"
          className="mt-6 inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--hairline)] bg-[var(--card)] px-4 py-2 text-sm font-medium text-[var(--text)] shadow-sm transition hover:bg-[var(--surface-2)]"
        >
          <ArrowLeft size={16} />
          返回说说管理
        </Link>
      </div>
    );
  }

  const initial: EditPostData = {
    id: post.id,
    content: post.content,
    location: post.location,
    lat: post.lat,
    lng: post.lng,
    createdAt: post.createdAt.toISOString(),
    media: post.media.map((m) => ({
      id: m.id,
      type: m.type,
      url: m.url,
      thumbUrl: m.thumbUrl ?? undefined,
      sortOrder: m.sortOrder,
    })),
  };

  return (
    <div className="space-y-4 admin-fade-up">
      {/* 顶部返回条 */}
      <div className="flex items-center gap-3">
        <Link
          href="/admin/posts"
          className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border border-[var(--hairline)] bg-[var(--card)] px-3 py-1.5 text-xs text-[var(--text)] shadow-sm transition hover:bg-[var(--surface-2)]"
        >
          <ArrowLeft size={14} />
          返回
        </Link>
        <p className="hidden min-w-0 truncate text-xs text-[var(--muted)] sm:block">
          正在编辑 · ID {post.id}
        </p>
      </div>

      {/* 表单（复刻 /publish 布局） */}
      <div className="publish-page">
        <EditPostForm initial={initial} />
      </div>
    </div>
  );
}