import AccountSettings from "@/components/admin/AccountSettings";

// 账户设置 · 修改登录密码 (已登录用户自己改自己的)
export default function AccountPage() {
  return (
    <div className="space-y-5 admin-fade-up">
      <header className="admin-page-head">
        <h1>账户设置</h1>
        <p>修改当前登录账号的密码。出于安全，修改已设密码时需要先验证当前密码。</p>
      </header>
      <AccountSettings />
    </div>
  );
}
