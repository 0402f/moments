import Link from "next/link";
import prisma from "@/lib/db";
import MapView from "@/components/map/MapView";
import { geocodeText } from "@/lib/geocode";

// 旅行地图: 取所有带位置的说说, 在地图上打点 / 连轨迹线。
// 只填了省市区(无 GPS)的说说无坐标, 用 location 实时兜底解析落点。
export const dynamic = "force-dynamic";
const geoCache = new Map<string, { lat: number; lng: number } | null>();

export default async function MapPage() {
  let points: {
    id: string;
    location?: string | null;
    lat: number;
    lng: number;
    content: string;
    createdAt: Date;
  }[] = [];

  try {
    const posts = await prisma.post.findMany({
      where: { location: { not: null } },
      orderBy: { createdAt: "asc" },
    });

    const resolved = await Promise.all(
      posts.map(async (p: any) => {
        let lat = typeof p.lat === "number" ? p.lat : undefined;
        let lng = typeof p.lng === "number" ? p.lng : undefined;
        if ((lat == null || lng == null) && p.location) {
          const cached = geoCache.get(p.location);
          const coord =
            cached !== undefined ? cached : await geocodeText(p.location);
          if (cached === undefined) geoCache.set(p.location, coord);
          if (coord) {
            lat = coord.lat;
            lng = coord.lng;
            void prisma.post
              .update({
                where: { id: p.id },
                data: { lat: coord.lat, lng: coord.lng },
              })
              .catch(() => {});
          }
        }
        if (lat == null || lng == null) return null;
        return {
          id: p.id,
          location: p.location,
          lat,
          lng,
          content: p.content,
          createdAt: p.createdAt,
        };
      })
    );
    points = resolved.filter(Boolean) as any[];
  } catch {
    points = [];
  }

  return (
    <div className="space-y-4">
      <h1 className="text-xl font-semibold">旅行地图</h1>
      <p className="text-sm text-[var(--muted)]">
        已记录 {points.length} 个地点。
      </p>

      <MapView
        points={points.map((p) => ({
          id: p.id,
          lat: p.lat,
          lng: p.lng,
          title: p.content.slice(0, 30) || "说说",
          location: p.location || undefined,
        }))}
      />

      {points.length > 0 && (
        <ul className="space-y-1 text-sm">
          {points.map((p) => (
            <li key={p.id}>
              <Link href={`/post/${p.id}`} className="hover:text-[var(--brand)]">
                📍 {p.location || `${p.lat}, ${p.lng}`} · {p.content.slice(0, 20) || "（无文字）"}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
