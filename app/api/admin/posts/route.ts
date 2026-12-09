import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import prisma from "@/lib/db";
import { z } from "zod";

export const dynamic = "force-dynamic";

// 管理端说说列表（支持分页/搜索/筛选，含已隐藏）
// GET /api/admin/posts?page=1&size=20&type=&q=&visible=
export async function GET(req: Request) {
  const admin = await requireOwner();
  if (!admin) return NextResponse.json({ error: "无权限" }, { status: 403 });

  const { searchParams } = new URL(req.url);
  const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10));
  const size = Math.min(50, Math.max(1, parseInt(searchParams.get("size") || "20", 10)));
  const q = (searchParams.get("q") || "").trim();
  const visible = searchParams.get("visible");
  const from = searchParams.get("from");
  const to = searchParams.get("to");

  const where: Record<string, any> = {};
  if (q) where.content = { contains: q };
  if (visible === "true") where.visible = true;
  else if (visible === "false") where.visible = false;
  if (from || to) {
    where.createdAt = {};
    if (from) where.createdAt.gte = new Date(from);
    if (to) where.createdAt.lte = new Date(to);
  }

  const [posts, total] = await Promise.all([
    prisma.post.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * size,
      take: size,
      include: {
        author: { select: { id: true, name: true, avatar: true } },
        media: { orderBy: { sortOrder: "asc" }, take: 9 },
        _count: { select: { likes: true, comments: true } },
      },
    }),
    prisma.post.count({ where }),
  ]);

  return NextResponse.json({
    posts: posts.map((p) => ({
      id: p.id,
      content: p.content,
      type: p.type,
      location: p.location,
      weather: p.weather,
      visible: p.visible,
      createdAt: p.createdAt.toISOString(),
      updatedAt: p.updatedAt.toISOString(),
      author: p.author,
      media: p.media,
      counts: { likes: p._count.likes, comments: p._count.comments },
    })),
    total,
    page,
    size,
    pages: Math.ceil(total / size),
  });
}
