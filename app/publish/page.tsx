import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { auth, requireCanPublish } from "@/lib/auth";
import PublishForm from "@/components/publish/PublishForm";

// 客户端发布页: 有发布权限的用户才能进入 (登录后右下角悬浮按钮跳转到这里)
export default async function PublishPage() {
  const session = await auth();
  if (!session?.user) redirect("/login");

  const user = await requireCanPublish();
  if (!user) {
    return (
      <div className="mx-auto max-w-md px-2 py-16 text-center">
        <p className="text-lg font-semibold text-[var(--text)]">暂无发布权限</p>
        <p className="mt-2 text-sm leading-relaxed text-[var(--muted)]">
          你的账户目前只能点赞、评论，发布权限由网站主人开启。
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-[var(--hairline)] bg-[var(--card)] px-4 py-2 text-sm font-medium text-[var(--text)] shadow-sm transition hover:bg-[var(--surface-2)]"
        >
          <ArrowLeft size={16} />
          返回首页
        </Link>
      </div>
    );
  }

  return (
    <div className="publish-page">
      <PublishForm />
    </div>
  );
}
