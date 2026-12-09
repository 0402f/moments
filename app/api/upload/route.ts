import { NextResponse } from "next/server";
import { requireCanPublish } from "@/lib/auth";
import { generateKey, putObject, thumbUrl, keyFromUrl } from "@/lib/storage";
import { compressVideo } from "@/lib/transcode";

export const runtime = "nodejs";

const MAX_BYTES = 200 * 1024 * 1024; // 200MB 上限

function extOf(name: string, contentType: string): string {
  const fromName = name.includes(".") ? name.split(".").pop()! : "";
  if (fromName && /^[a-z0-9]+$/i.test(fromName)) return fromName;
  const fromType = contentType.split("/")[1] || "";
  return fromType.replace(/[^a-z0-9]/gi, "") || "bin";
}

// POST 上传媒体到 OSS (需发布权限)
export async function POST(req: Request) {
  const user = await requireCanPublish();
  if (!user) return NextResponse.json({ error: "无发布权限" }, { status: 403 });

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
    return NextResponse.json({ error: "文件过大(上限200MB)" }, { status: 413 });
  }

  try {
    const buf = Buffer.from(await file.arrayBuffer());
    const contentType = file.type || "application/octet-stream";
    const isImage = contentType.startsWith("image/");
    const isVideo = contentType.startsWith("video/");
    const type = isImage ? "image" : isVideo ? "video" : "file";

    // 视频压缩成小体积(封面背景/说说视频通用), 失败(ffmpeg 未就绪等)回退原视频
    let finalBuf: Buffer = buf;
    let finalContentType = contentType;
    let key = await generateKey(extOf(file.name, contentType));
    if (isVideo) {
      try {
        finalBuf = await compressVideo(buf);
        finalContentType = "video/mp4";
        key = await generateKey("mp4"); // 压缩后统一 mp4
      } catch {
        // 压缩失败, 用原视频上传, 不影响功能
      }
    }

    const url = await putObject(key, finalBuf, finalContentType);

    return NextResponse.json({
      url,
      key: keyFromUrl(url),
      type,
      thumbUrl: isImage ? await thumbUrl(key) : undefined,
      contentType: finalContentType,
      size: file.size,
    });
  } catch (e: any) {
    console.error("[upload]", e);
    return NextResponse.json(
      { error: e?.message || "上传失败" },
      { status: 500 }
    );
  }
}
