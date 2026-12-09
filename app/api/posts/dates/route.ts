import { NextResponse } from "next/server";
import prisma from "@/lib/db";
import { dayKeyShanghai, type DayCount } from "@/lib/feedDate";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// GET /api/posts/dates  有说说的日期索引 (上海自然日, 降序)
export async function GET() {
  const rows = await prisma.post.findMany({
    where: { visible: true },
    select: { createdAt: true },
    orderBy: { createdAt: "desc" },
  });

  const map = new Map<string, number>();
  for (const row of rows) {
    const key = dayKeyShanghai(row.createdAt);
    map.set(key, (map.get(key) || 0) + 1);
  }

  const dates: DayCount[] = Array.from(map.entries())
    .map(([date, count]) => ({ date, count }))
    .sort((a, b) => (a.date < b.date ? 1 : -1));

  return NextResponse.json({ dates });
}
