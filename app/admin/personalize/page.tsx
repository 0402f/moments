import { requireOwner } from "@/lib/auth";
import { getSiteProfile } from "@/lib/site";
import { normalizeTheme, themeLabel } from "@/lib/themes";
import PersonalizeSettings from "@/components/admin/PersonalizeSettings";

// Owner 专属 · 个性化设置 (公开站点主题)
export default async function PersonalizePage() {
  const owner = await requireOwner();
  if (!owner)
    return <p className="text-[var(--muted)]">无权限：仅管理员可设置个性化。</p>;

  const profile = await getSiteProfile();
  const theme = normalizeTheme(profile.theme);

  return (
    <div className="space-y-5 admin-fade-up">
      <header className="admin-page-head">
        <h1>主题外观</h1>
        <p>
          选择一套站点氛围（不只换色），当前：{themeLabel(theme)}。
        </p>
      </header>
      <PersonalizeSettings initialTheme={theme} />
    </div>
  );
}
