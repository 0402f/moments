import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";
import { z } from "zod";

const Schema = z.object({
  content: z.string().min(1).max(2000),
  parentId: z.string().optional(),
});

// GET 评论列表(含楼中楼树 + 用户信息)
export async function GET(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const comments = await prisma.comment.findMany({
    where: { postId: params.id },
    include: { user: { select: { name: true, avatar: true } } },
    orderBy: { createdAt: "asc" },
  });

  // 构建树形结构
  const map = new Map<string, any>();
  const roots: any[] = [];
  comments.forEach((c: any) => map.set(c.id, { ...c, replies: [] }));
  comments.forEach((c: any) => {
    const node = map.get(c.id);
    if (c.parentId && map.has(c.parentId)) map.get(c.parentId).replies.push(node);
    else roots.push(node);
  });

  return NextResponse.json(roots);
}

// POST 评论 / 回复 (需登录)
export async function POST(
  req: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

  const parsed = Schema.safeParse(await req.json());
  if (!parsed.success)
    return NextResponse.json({ error: "参数错误" }, { status: 400 });

  const comment = await prisma.comment.create({
    data: {
      postId: params.id,
      userId: (session.user as any).id,
      content: parsed.data.content,
      parentId: parsed.data.parentId,
    },
    include: { user: { select: { name: true, avatar: true } } },
  });

  const count = await prisma.comment.count({ where: { postId: params.id } });

  revalidatePath("/");

  return NextResponse.json({ comment, count }, { status: 201 });
}
