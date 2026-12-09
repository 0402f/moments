import { requireOwner } from "@/lib/auth";
import { getPublicSettingsView } from "@/lib/runtimeConfig";
import SystemSettingsForm from "@/components/admin/SystemSettingsForm";

// Owner 专属 · 系统配置 (OSS / SMTP / 天气)
export default async function SystemSettingsPage() {
  const owner = await requireOwner();
  if (!owner) {
    return (
      <p className="text-[var(--muted)]">无权限：仅管理员可修改系统配置。</p>
    );
  }

  const initial = await getPublicSettingsView();

  return (
    <div className="space-y-5 admin-fade-up">
      <header className="admin-page-head">
        <h1>系统配置</h1>
        <p>配置阿里云 OSS、邮箱验证码 SMTP、心知天气 API，保存后立即生效。</p>
      </header>
      <SystemSettingsForm initial={initial} />
    </div>
  );
}
