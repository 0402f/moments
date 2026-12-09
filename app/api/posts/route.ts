import { NextResponse } from "next/server";
import { requireCanPublish } from "@/lib/auth";
import prisma from "@/lib/db";
import { shanghaiDayRange } from "@/lib/feedDate";
import { getWeatherByPlace, getWeatherNow } from "@/lib/weather";
import { geocodeText } from "@/lib/geocode";
import { z } from "zod";

export const dynamic = "force-dynamic";

const postInclude = {
  author: { select: { id: true, name: true, avatar: true } },
  media: { orderBy: { sortOrder: "asc" as const } },
  _count: { select: { likes: true, comments: true } },
};

// GET 公开说说列表
// ?on=YYYY-MM-DD 按上海自然日取该日全部; 否则取最近一批
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const on = searchParams.get("on");

  if (on) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(on)) {
      return NextResponse.json({ error: "日期格式无效" }, { status: 400 });
    }
    let range: { start: Date; end: Date };
    try {
      range = shanghaiDayRange(on);
    } catch {
      return NextResponse.json({ error: "日期无效" }, { status: 400 });
    }
    const posts = await prisma.post.findMany({
      where: {
        visible: true,
        createdAt: { gte: range.start, lt: range.end },
      },
      orderBy: { createdAt: "desc" },
      include: postInclude,
    });
    return NextResponse.json(posts);
  }

  const posts = await prisma.post.findMany({
    where: { visible: true },
    orderBy: { createdAt: "desc" },
    take: 50,
    include: postInclude,
  });
  return NextResponse.json(posts);
}

const MediaSchema = z.object({
  type: z.string(),
  url: z.string(),
  thumbUrl: z.string().optional(),
  sortOrder: z.number().optional(),
  width: z.number().optional(),
  height: z.number().optional(),
});

const CreateSchema = z.object({
  content: z.string(),
  type: z.string().default("text"),
  location: z.string().optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  // 手动选区时的心知天气查询名 (如「杭州」); 有经纬度时优先走坐标
  placeQuery: z.string().optional(),
  // 可选自定义发布时间 (ISO); 不传则用服务器当前时间
  createdAt: z.string().optional(),
  media: z.array(MediaSchema).optional(),
});

function parseCreatedAt(raw?: string): Date | null {
  if (!raw || !raw.trim()) return null;
  const d = new Date(raw);
  if (Number.isNaN(d.getTime())) return null;
  // 允许补记过去; 最多比「现在」超前 24 小时 (时区误差)
  const max = Date.now() + 24 * 3600 * 1000;
  const min = new Date("2000-01-01T00:00:00.000Z").getTime();
  if (d.getTime() > max || d.getTime() < min) return null;
  return d;
}

// 由媒体列表推断主类型
function inferType(media?: z.infer<typeof MediaSchema>[]): string {
  if (!media || media.length === 0) return "text";
  if (media.some((m) => m.type === "video")) return "video";
  if (media.some((m) => m.type === "image")) return "image";
  return "text";
}

// POST 发布说说 (需发布权限)
export async function POST(req: Request) {
  const user = await requireCanPublish();
  if (!user) return NextResponse.json({ error: "无发布权限" }, { status: 403 });

  const parsed = CreateSchema.safeParse(await req.json());
  if (!parsed.success)
    return NextResponse.json({ error: "参数错误" }, { status: 400 });

  const data = parsed.data;
  if (!data.content.trim() && (!data.media || data.media.length === 0)) {
    return NextResponse.json({ error: "内容或媒体至少一项" }, { status: 400 });
  }
  const type = inferType(data.media);

  // 坐标补全: 用户只选了省市区(无 GPS)时 lat/lng 为空, 用地名反查坐标,
  // 让带位置的说说能在地图上落点。失败/无 key 则保持空(不阻塞发布)。
  let finalLat = typeof data.lat === "number" ? data.lat : undefined;
  let finalLng = typeof data.lng === "number" ? data.lng : undefined;
  if (finalLat == null || finalLng == null) {
    const q = (data.location || data.placeQuery || "").trim();
    if (q) {
      const coord = await geocodeText(q);
      if (coord) {
        finalLat = coord.lat;
        finalLng = coord.lng;
      }
    }
  }

  let createdAt: Date | undefined;
  if (data.createdAt) {
    const parsedAt = parseCreatedAt(data.createdAt);
    if (!parsedAt) {
      return NextResponse.json(
        { error: "发布时间无效（须在 2000 年之后，且不超过当前 24 小时）" },
        { status: 400 }
      );
    }
    createdAt = parsedAt;
  }

  // 查天气快照 (失败/未配置不阻塞发布)
  // 逻辑1: 有经纬度 → 按坐标查
  // 逻辑2: 无坐标但有预设地区 query / 地名 → 按城市名查
  let weather: string | undefined;
  if (typeof data.lat === "number" && typeof data.lng === "number") {
    const w = await getWeatherNow(data.lat, data.lng);
    if (w) weather = JSON.stringify(w);
  } else {
    const place = (data.placeQuery || data.location || "").trim();
    if (place) {
      const w = await getWeatherByPlace(place);
      if (w) weather = JSON.stringify(w);
    }
  }

  // 事务: 写 post + media (作者为当前有发布权限的账户)
  const post = await prisma.$transaction(async (tx) => {
    const p = await tx.post.create({
      data: {
        authorId: user.id,
        content: data.content,
        type,
        location: data.location,
        lat: finalLat ?? null,
        lng: finalLng ?? null,
        weather,
        ...(createdAt ? { createdAt } : {}),
      },
    });
    if (data.media && data.media.length > 0) {
      await tx.media.createMany({
        data: data.media.map((m, i) => ({
          postId: p.id,
          type: m.type,
          url: m.url,
          thumbUrl: m.thumbUrl,
          sortOrder: m.sortOrder ?? i,
          width: m.width,
          height: m.height,
        })),
      });
    }
    return p;
  });

  return NextResponse.json(post, { status: 201 });
}
