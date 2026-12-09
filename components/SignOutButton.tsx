"use client";

import { LogOut } from "lucide-react";

// 退出登录按钮: 走服务端 /api/auth/logout (直接清 Cookie), 比客户端 signOut 可靠。
export default function SignOutButton() {
  async function handleSignOut() {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {
      // 兜底: 万一接口异常, 退回内置签退页
      window.location.href = "/api/auth/signout?callbackUrl=/";
      return;
    }
    // 无论接口是否 302, 都强制回首页并整页刷新, 让服务端重新读取会话
    window.location.href = "/";
  }

  return (
    <button
      onClick={handleSignOut}
      className="me-signout flex w-full items-center justify-center gap-2 px-4 py-3 text-sm font-medium transition"
    >
      <LogOut size={16} />
      退出登录
    </button>
  );
}
