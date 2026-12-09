import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import prisma from "@/lib/db";

// POST 点赞 / 取消点赞 (需登录)
export async function POST(
  _req: Request,
  { params }: { params: { id: string } }
) {
  const session = await auth();
  if (!session?.user) return NextResponse.json({ error: "请先登录" }, { status: 401 });

  const userId = (session.user as any).id;
  const postId = params.id;

  const existing = await prisma.like.findUnique({
    where: { postId_userId: { postId, userId } },
  });

  if (existing) {
    await prisma.like.delete({ where: { id: existing.id } });
    revalidatePath("/");
    return NextResponse.json({ liked: false });
  }

  await prisma.like.create({ data: { postId, userId } });
  revalidatePath("/");
  return NextResponse.json({ liked: true });
}
