import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { getToken } from "next-auth/jwt";

// 拦截 /admin 下的所有路由, 未登录直接跳转登录页。
// 用 getToken (edge 安全, 不连数据库) 做"是否登录"粗粒度拦截;
// "是否 Owner" 的细粒度校验在 lib/auth.ts 的 requireOwner() 里(服务端组件/API 再兜一层)。
export async function middleware(req: NextRequest) {
  const token = await getToken({
    req,
    secret: process.env.AUTH_SECRET!,
  } as any);
  if (!token) {
    const url = new URL("/moment", req.url);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
