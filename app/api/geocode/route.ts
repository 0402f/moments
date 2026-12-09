import { NextResponse } from "next/server";
import { reverseGeocodeDetailed } from "@/lib/map";

export const runtime = "nodejs";

// GET /api/geocode?lat=&lng=  逆地理: 坐标 → 区县级可读地址
export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const lat = Number(searchParams.get("lat"));
  const lng = Number(searchParams.get("lng"));

  if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
    return NextResponse.json({ error: "缺少有效经纬度" }, { status: 400 });
  }
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) {
    return NextResponse.json({ error: "经纬度超出范围" }, { status: 400 });
  }

  const result = await reverseGeocodeDetailed(lat, lng);
  if (!result?.label) {
    return NextResponse.json(
      { error: "无法解析位置", label: null },
      { status: 404 }
    );
  }

  return NextResponse.json({
    label: result.label,
    weatherQuery: result.weatherQuery,
    city: result.city,
    district: result.district,
    province: result.province,
  });
}
