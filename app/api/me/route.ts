import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

export const runtime = "nodejs";

// PUT 更新当前登录用户的昵称/头像 (需登录)
export async function PUT(req: Request) {
  const session = await auth();
  const u = session?.user as any;
  if (!u?.id) return NextResponse.json({ error: "未登录" }, { status: 401 });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求体无效" }, { status: 400 });
  }

  const data: { name?: string; avatar?: string } = {};
  if (typeof body.name === "string" && body.name.trim()) {
    data.name = body.name.trim().slice(0, 30);
  }
  if (typeof body.avatar === "string") {
    data.avatar = body.avatar;
  }
  if (Object.keys(data).length === 0) {
    return NextResponse.json({ error: "无可更新内容" }, { status: 400 });
  }

  const user = await prisma.user.update({ where: { id: u.id }, data });
  return NextResponse.json({ name: user.name, avatar: user.avatar });
}
