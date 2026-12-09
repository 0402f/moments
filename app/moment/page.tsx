import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import AdminLoginForm from "@/components/admin/AdminLoginForm";

export const metadata = { title: "管理后台登录 · moments" };

// 管理登录入口(隐藏路由): 已登录的管理员直接进后台, 否则展示专属登录界面
export default async function AdminGatePage() {
  const session = await auth();
  const u = session?.user as any;
  const canPublish = u?.role === "owner" || u?.canPublish === true;
  if (canPublish) redirect("/admin");
  return <AdminLoginForm />;
}
