import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import prisma from "@/lib/db";
import { z } from "zod";
import { revalidatePath } from "next/cache";

export const dynamic = "force-dynamic";

const EditMediaSchema = z.object({
  id: z.string().optional(),
  type: z.string(),
  url: z.string(),
  thumbUrl: z.string().optional(),
  sortOrder: z.number().optional(),
});

const UpdateSchema = z.object({
  content: z.string().optional(),
  visible: z.boolean().optional(),
  location: z.string().nullable().optional(),
  lat: z.number().nullable().optional(),
  lng: z.number().nullable().optional(),
  createdAt: z.string().optional(),
  media: z.array(EditMediaSchema).optional(),
});

// 由媒体列表推断主类型（与发布端一致）
function inferType(media?: { type: string }[]): string {
  if (!media || media.length === 0) return "text";
  if (media.some((m) => m.type === "video")) return "video";
  if (media.some((m) => m.type === "image")) return "image";
  return "text";
}

// PUT 更新说说内容/可见性/媒体
export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireOwner();
  if (!admin) return NextResponse.json({ error: "无权限" }, { status: 403 });

  const { id } = await params;
  const parsed = UpdateSchema.safeParse(await req.json());
  if (!parsed.success)
    return NextResponse.json({ error: "参数错误" }, { status: 400 });

  const { media, ...rest } = parsed.data;

  const data: Record<string, any> = {};
  if (typeof rest.content === "string") data.content = rest.content;
  if (typeof rest.visible === "boolean") data.visible = rest.visible;
  if (rest.location !== undefined) data.location = rest.location;
  if (rest.lat !== undefined) data.lat = rest.lat;
  if (rest.lng !== undefined) data.lng = rest.lng;
  if (typeof rest.createdAt === "string") {
    const d = new Date(rest.createdAt);
    if (Number.isNaN(d.getTime())) {
      return NextResponse.json({ error: "发布时间格式无效" }, { status: 400 });
    }
    // 与发布端一致：允许补记过去，最多超前当前 24 小时
    const max = Date.now() + 24 * 3600 * 1000;
    const min = new Date("2000-01-01T00:00:00.000Z").getTime();
    if (d.getTime() > max || d.getTime() < min) {
      return NextResponse.json(
        { error: "发布时间超出允许范围（2000 年至今 + 24h）" },
        { status: 400 }
      );
    }
    data.createdAt = d;
  }

  await prisma.$transaction(async (tx) => {
    // 1) 更新说说文本/可见性/位置
    if (Object.keys(data).length > 0) {
      await tx.post.update({ where: { id }, data });
    }

    // 2) 媒体差异化更新（保留已有、删除移除、新增上传），并重算主类型
    if (typeof media !== "undefined") {
      const existing = await tx.media.findMany({
        where: { postId: id },
        select: { id: true },
      });
      const existingIds = new Set(existing.map((m) => m.id));
      const keepIds = new Set(
        (media || []).filter((m) => m.id).map((m) => m.id as string)
      );
      const toDelete = [...existingIds].filter((x) => !keepIds.has(x));
      if (toDelete.length > 0) {
        await tx.media.deleteMany({ where: { id: { in: toDelete } } });
      }
      for (const m of media || []) {
        if (m.id && existingIds.has(m.id)) {
          await tx.media.update({
            where: { id: m.id },
            data: { sortOrder: m.sortOrder ?? 0 },
          });
        } else {
          await tx.media.create({
            data: {
              postId: id,
              type: m.type,
              url: m.url,
              thumbUrl: m.thumbUrl,
              sortOrder: m.sortOrder ?? 0,
            },
          });
        }
      }
      const type = inferType(media);
      await tx.post.update({ where: { id }, data: { type } });
    }
  });

  revalidatePath("/");
  revalidatePath("/admin/posts");
  return NextResponse.json({ ok: true });
}

// DELETE 删除单条说说（硬删除，级联清理媒体/点赞/评论）
export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const admin = await requireOwner();
  if (!admin) return NextResponse.json({ error: "无权限" }, { status: 403 });

  const { id } = await params;

  // 先查 OSS 媒体 URL，用于后续清理提示（可选扩展）
  const post = await prisma.post.findUnique({
    where: { id },
    select: { id: true, media: { select: { url: true } } },
  });
  if (!post) return NextResponse.json({ error: "说说不存在" }, { status: 404 });

  await prisma.post.delete({ where: { id } });
  revalidatePath("/");
  revalidatePath("/admin/posts");
  return NextResponse.json({ ok: true });
}
