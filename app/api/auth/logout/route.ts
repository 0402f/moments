import { signOut } from "@/lib/auth";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

// 服务端签退: 直接清除会话 Cookie 并返回 200。
// 相比客户端 next-auth signOut()(依赖 CSRF + 浏览器回调流), 此方式更稳,
// 部署到反向代理 / 跨主机访问时也不会出现「点了退出却仍然登录」的问题。
// 跳转交给客户端(同源 window.location.href), 避免服务端重定向到内网地址。
export async function POST() {
  // redirect:false —— 只清除会话 Cookie(内部通过 cookies().set()), 不抛出 Next 内部重定向
  await signOut({ redirect: false });
  return NextResponse.json({ ok: true });
}
