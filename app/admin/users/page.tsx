import { requireOwner } from "@/lib/auth";
import prisma from "@/lib/db";
import UserManager from "@/components/admin/UserManager";

// Owner 专属 · 账户管理
export default async function UsersPage() {
  const admin = await requireOwner();
  if (!admin) return <p className="text-[var(--muted)]">无权限：仅管理员可访问账户管理。</p>;

  const users = await prisma.user.findMany({
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      name: true,
      email: true,
      avatar: true,
      role: true,
      canPublish: true,
      createdAt: true,
      _count: { select: { posts: true, comments: true, likes: true } },
    },
  });

  const list = users.map((u) => ({
    id: u.id,
    name: u.name,
    email: u.email,
    avatar: u.avatar,
    role: u.role,
    canPublish: u.canPublish,
    createdAt: u.createdAt.toISOString(),
    counts: {
      posts: u._count.posts,
      comments: u._count.comments,
      likes: u._count.likes,
    },
  }));

  const publishCount = list.filter((u) => u.canPublish).length;

  return (
    <div className="space-y-5 admin-fade-up">
      <header className="admin-page-head">
        <h1>账户管理</h1>
        <p>
          共 {list.length} 个账户 · {publishCount} 人可发说说
        </p>
      </header>
      <UserManager users={list} />
    </div>
  );
}
