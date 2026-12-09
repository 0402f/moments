import { requireOwner } from "@/lib/auth";
import { getSiteProfile } from "@/lib/site";
import ProfileSettings from "@/components/admin/ProfileSettings";

// Owner 专属 · 个人信息设置 (头像/昵称/封面背景)
export default async function ProfilePage() {
  const owner = await requireOwner();
  if (!owner)
    return <p className="text-[var(--muted)]">无权限：仅管理员可设置个人信息。</p>;

  const profile = await getSiteProfile();

  return (
    <div className="space-y-5 admin-fade-up">
      <header className="admin-page-head">
        <h1>站点资料</h1>
        <p>设置「此刻」主人的头像、昵称、签名与首页封面背景。</p>
      </header>
      <ProfileSettings
        profile={{
          nickname: profile.nickname,
          slogan: profile.slogan,
          avatar: profile.avatar,
          coverType: profile.coverType,
          coverUrl: profile.coverUrl,
          coverThumbUrl: profile.coverThumbUrl,
        }}
      />
    </div>
  );
}
