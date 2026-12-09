import AdminShell from "@/components/admin/AdminShell";

// 管理后台统一外壳: 左侧 Tab 导航 + 移动端抽屉 + 皮肤切换
export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <AdminShell>{children}</AdminShell>;
}
