import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import bcrypt from "bcryptjs";
import { verifyCode } from "@/lib/otp";

export const runtime = "nodejs";

// GET 查询当前登录用户是否已设置密码
export async function GET() {
  const session = await auth();
  const u = session?.user as any;
  if (!u?.id)
    return NextResponse.json({ loggedIn: false, hasPassword: false });
  const user = await prisma.user.findUnique({
    where: { id: u.id },
    select: { passwordHash: true },
  });
  return NextResponse.json({ loggedIn: true, hasPassword: !!user?.passwordHash });
}

// POST 修改密码 (需登录): 通过「邮箱验证码」验证身份, 无需输入当前密码。
// 邮箱取自当前会话, 防止越权修改他人密码。
export async function POST(req: Request) {
  const session = await auth();
  const u = session?.user as any;
  if (!u?.id) return NextResponse.json({ error: "未登录" }, { status: 401 });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求体无效" }, { status: 400 });
  }

  const code = typeof body.code === "string" ? body.code.trim() : "";
  const newPassword = typeof body.newPassword === "string" ? body.newPassword : "";

  if (!code) {
    return NextResponse.json({ error: "请输入邮箱验证码" }, { status: 400 });
  }
  if (newPassword.length < 6) {
    return NextResponse.json({ error: "新密码至少 6 位" }, { status: 400 });
  }

  const email = u.email;
  if (!email) {
    return NextResponse.json(
      { error: "当前账号未绑定邮箱，无法验证" },
      { status: 400 }
    );
  }

  // 校验邮箱验证码 (取最新一条未过期未使用的码); 通过即视为身份合法
  const ok = await verifyCode(email, code);
  if (!ok) {
    return NextResponse.json(
      { error: "验证码错误或已过期" },
      { status: 400 }
    );
  }

  const hash = await bcrypt.hash(newPassword, 10);
  await prisma.user.update({
    where: { id: u.id },
    data: { passwordHash: hash },
  });

  return NextResponse.json({ ok: true });
}
