import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import prisma from "@/lib/db";
import { isThemeKey } from "@/lib/themes";

export const runtime = "nodejs";

// PUT 更新站点主人资料 (仅 Owner)
export async function PUT(req: Request) {
  const owner = await requireOwner();
  if (!owner) return NextResponse.json({ error: "无权限" }, { status: 403 });

  let body: any;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "请求体无效" }, { status: 400 });
  }

  const nickname =
    typeof body.nickname === "string" && body.nickname.trim()
      ? body.nickname.trim().slice(0, 30)
      : undefined;

  const slogan =
    typeof body.slogan === "string"
      ? body.slogan.trim().slice(0, 60)
      : undefined;

  const coverType = ["none", "image", "video"].includes(body.coverType)
    ? body.coverType
    : undefined;

  const theme = typeof body.theme === "string" && isThemeKey(body.theme)
    ? body.theme
    : undefined;

  const profile = await prisma.siteProfile.upsert({
    where: { id: "singleton" },
    update: {
      ...(nickname !== undefined ? { nickname } : {}),
      ...(slogan !== undefined ? { slogan } : {}),
      ...(typeof body.avatar === "string" ? { avatar: body.avatar } : {}),
      ...(coverType !== undefined ? { coverType } : {}),
      ...(typeof body.coverUrl === "string" ? { coverUrl: body.coverUrl } : {}),
      ...(typeof body.coverThumbUrl === "string"
        ? { coverThumbUrl: body.coverThumbUrl }
        : {}),
      ...(theme !== undefined ? { theme } : {}),
    },
    create: {
      id: "singleton",
      nickname: nickname || "此刻",
      slogan: slogan || "记录生活的每一刻",
      avatar: typeof body.avatar === "string" ? body.avatar : null,
      coverType: coverType || "none",
      coverUrl: typeof body.coverUrl === "string" ? body.coverUrl : null,
      coverThumbUrl:
        typeof body.coverThumbUrl === "string" ? body.coverThumbUrl : null,
      theme: theme || "aurora",
    },
  });

  // 同步管理员账户的头像/昵称, 使账户列表与说说动态中的头像/昵称一并更新
  const userPatch: { avatar?: string; name?: string } = {};
  if (typeof body.avatar === "string") userPatch.avatar = body.avatar;
  if (nickname !== undefined) userPatch.name = nickname;
  if (Object.keys(userPatch).length > 0) {
    await prisma.user.update({
      where: { id: owner.id },
      data: userPatch,
    });
  }

  return NextResponse.json({ profile });
}
