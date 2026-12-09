import { NextResponse } from "next/server";
import { requireOwner } from "@/lib/auth";
import { pingOss, resetOssClient } from "@/lib/storage";
import { invalidateRuntimeConfigCache } from "@/lib/runtimeConfig";

export const runtime = "nodejs";

// POST /api/admin/settings/oss-test  探测 OSS 是否可上传
export async function POST() {
  const owner = await requireOwner();
  if (!owner) return NextResponse.json({ error: "无权限" }, { status: 403 });

  invalidateRuntimeConfigCache();
  resetOssClient();
  const result = await pingOss();
  if (!result.ok) {
    return NextResponse.json({ ok: false, error: result.error }, { status: 500 });
  }
  return NextResponse.json({ ok: true, url: result.url });
}
