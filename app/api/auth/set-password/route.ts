import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import bcrypt from "bcryptjs";

export const runtime = "nodejs";

// GET 查询当前用户是否已设置密码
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

// POST 设置/修改密码 (需登录)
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

  const password = typeof body.password === "string" ? body.password : "";
  if (password.length < 6) {
    return NextResponse.json({ error: "密码至少 6 位" }, { status: 400 });
  }

  const hash = await bcrypt.hash(password, 10);
  await prisma.user.update({
    where: { id: u.id },
    data: { passwordHash: hash },
  });

  return NextResponse.json({ ok: true });
}
