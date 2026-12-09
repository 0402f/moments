import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import prisma from "@/lib/db";
import { z } from "zod";

// PATCH 切换某账户的发布权限 (仅 Owner/管理员)
export async function PATCH(
  req: Request,
  { params }: { params: { id: string } }
) {
  const admin = await requireOwner();
  if (!admin) return NextResponse.json({ error: "无权限" }, { status: 403 });

  const target = await prisma.user.findUnique({ where: { id: params.id } });
  if (!target) return NextResponse.json({ error: "账户不存在" }, { status: 404 });

  // 管理员自身(owner)的发布权限恒定开启, 不允许改动
  if (target.role === "owner") {
    return NextResponse.json(
      { error: "管理员账号权限不可更改" },
      { status: 400 }
    );
  }

  const parsed = z
    .object({ canPublish: z.boolean() })
    .safeParse(await req.json().catch(() => ({})));
  if (!parsed.success)
    return NextResponse.json({ error: "参数错误" }, { status: 400 });

  const updated = await prisma.user.update({
    where: { id: params.id },
    data: { canPublish: parsed.data.canPublish },
    select: { id: true, canPublish: true },
  });

  return NextResponse.json({ ok: true, canPublish: updated.canPublish });
}
