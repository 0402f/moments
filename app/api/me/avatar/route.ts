import { NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { generateKey, putObject } from "@/lib/storage";

export const runtime = "nodejs";

const MAX_BYTES = 5 * 1024 * 1024; // 5MB 上限

// POST 上传头像 (仅需登录, 无需发布权限)
export async function POST(req: Request) {
  const session = await auth();
  const u = session?.user as any;
  if (!u?.id) return NextResponse.json({ error: "未登录" }, { status: 401 });

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return NextResponse.json({ error: "请使用 multipart/form-data" }, { status: 400 });
  }

  const file = form.get("file");
  if (!(file instanceof File)) {
    return NextResponse.json({ error: "缺少文件" }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "文件过大(上限5MB)" }, { status: 413 });
  }
  const contentType = file.type || "image/jpeg";
  if (!contentType.startsWith("image/")) {
    return NextResponse.json({ error: "仅支持图片" }, { status: 400 });
  }

  try {
    const ext =
      (file.name.includes(".") ? file.name.split(".").pop() : "jpg") || "jpg";
    const key = await generateKey(ext.replace(/[^a-z0-9]/gi, "") || "jpg");
    const buf = Buffer.from(await file.arrayBuffer());
    const url = await putObject(key, buf, contentType);
    return NextResponse.json({ url });
  } catch (e: any) {
    console.error("[avatar upload]", e);
    return NextResponse.json(
      { error: e?.message || "上传失败" },
      { status: 500 }
    );
  }
}
