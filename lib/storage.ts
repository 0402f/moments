import OSS from "ali-oss";
import {
  getRuntimeConfig,
  invalidateRuntimeConfigCache,
} from "@/lib/runtimeConfig";

// 阿里云 OSS 封装层
// 媒体文件通过「服务端接收文件 -> 直传 OSS」, 数据库只存 URL。
// 配置来源: 后台「系统配置」优先, 未填回退环境变量。

let client: any = null;
let clientSig = "";

export function resetOssClient() {
  client = null;
  clientSig = "";
}

function ossErrorMessage(e: any): string {
  const code = e?.code || e?.name || "";
  const msg = e?.message || String(e);
  if (/AccessControlList|ObjectAcl|acl is not supported|AclDenied/i.test(`${code} ${msg}`)) {
    return "当前 Bucket 可能已关闭对象 ACL。请在阿里云控制台为 Bucket 设置公共读，或添加允许 GetObject 的策略后重试。";
  }
  if (/InvalidAccessKeyId|SignatureDoesNotMatch|AccessDenied/i.test(`${code} ${msg}`)) {
    return `OSS 鉴权失败 (${code || "Auth"}): 请核对 AccessKey / Secret / Bucket 权限。${msg}`;
  }
  if (/NoSuchBucket/i.test(`${code} ${msg}`)) {
    return `OSS Bucket 不存在或 Region 不匹配: ${msg}`;
  }
  return `OSS 上传失败${code ? ` [${code}]` : ""}: ${msg}`;
}

async function getClient(): Promise<any> {
  // 上传前刷新短缓存, 避免刚改完密钥仍用旧配置
  invalidateRuntimeConfigCache();
  const cfg = (await getRuntimeConfig()).oss;
  const sig = `${cfg.region}|${cfg.bucket}|${cfg.accessKeyId}|${cfg.accessKeySecret}`;
  if (client && clientSig === sig) return client;
  if (!cfg.region || !cfg.bucket || !cfg.accessKeyId || !cfg.accessKeySecret) {
    throw new Error(
      "OSS 未配置：请在后台「系统配置」填写完整 Region / Bucket / AccessKey ID / AccessKey Secret"
    );
  }
  const region = cfg.region.replace(/^https?:\/\//, "").replace(/\.aliyuncs\.com$/, "");
  client = new OSS({
    region,
    bucket: cfg.bucket,
    accessKeyId: cfg.accessKeyId,
    accessKeySecret: cfg.accessKeySecret,
    // 明确 endpoint, 减少部分服务器 DNS / 路由问题
    endpoint: `https://${region}.aliyuncs.com`,
    secure: true,
    timeout: 120_000,
  });
  clientSig = sig;
  return client;
}

/** 拼接对外访问 URL (优先走 CDN / OSS 域名) */
export async function publicUrl(objectKey: string): Promise<string> {
  const cfg = (await getRuntimeConfig()).oss;
  const region = (cfg.region || "").replace(/^https?:\/\//, "").replace(/\.aliyuncs\.com$/, "");
  const base =
    cfg.cdnHost ||
    (cfg.bucket && region
      ? `https://${cfg.bucket}.${region}.aliyuncs.com`
      : "");
  if (!base) throw new Error("OSS CDN/域名未配置");
  return `${base.replace(/\/$/, "")}/${objectKey.replace(/^\//, "")}`;
}

/** 生成对象 key: moments/2026/08/15/<uuid>.<ext> */
export async function generateKey(ext: string, date = new Date()): Promise<string> {
  const cfg = (await getRuntimeConfig()).oss;
  const prefix = (cfg.prefix || "moments").replace(/^\/+|\/+$/g, "");
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  const name = crypto.randomUUID();
  const cleanExt = ext.replace(/^\./, "").toLowerCase();
  return `${prefix}/${y}/${m}/${d}/${name}.${cleanExt}`;
}

/**
 * 服务端直传: 把 Buffer 上传到 OSS 指定 key, 返回公共 URL。
 * 优先尝试 public-read; 若 Bucket 关闭了 ACL 则回退为不设对象 ACL。
 */
export async function putObject(
  key: string,
  body: Buffer,
  contentType?: string
): Promise<string> {
  const c = await getClient();
  try {
    let res;
    try {
      res = await c.put(key, body, {
        mime: contentType,
        headers: { "x-oss-object-acl": "public-read" },
      });
    } catch (e: any) {
      const text = `${e?.code || ""} ${e?.message || ""}`;
      if (/AccessControlList|ObjectAcl|not supported|AclDenied|AccessDenied/i.test(text)) {
        // 新版 Bucket 常默认关闭 ACL, 改由 Bucket 策略控制公共读
        res = await c.put(key, body, { mime: contentType });
      } else {
        throw e;
      }
    }
    if (res.res.status !== 200 && res.res.status !== 203) {
      throw new Error(`OSS 上传失败: HTTP ${res.res.status}`);
    }
    return publicUrl(key);
  } catch (e: any) {
    resetOssClient();
    throw new Error(ossErrorMessage(e));
  }
}

/** 探测 OSS 是否可写 (管理员自检) */
export async function pingOss(): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  try {
    const key = await generateKey("txt");
    const url = await putObject(
      key,
      Buffer.from(`moments-oss-ping ${new Date().toISOString()}`, "utf8"),
      "text/plain"
    );
    return { ok: true, url };
  } catch (e: any) {
    return { ok: false, error: e?.message || "OSS 探测失败" };
  }
}

/** 图片缩略图 URL */
export async function thumbUrl(objectKey: string, width = 400): Promise<string> {
  const base = await publicUrl(objectKey);
  if (!base.includes("aliyuncs.com")) return base;
  return `${base}?x-oss-process=image/resize,w_${width}/quality,q_80`;
}

/** 从全 URL 反推 object key */
export function keyFromUrl(url: string): string {
  try {
    const u = new URL(url);
    return u.pathname.replace(/^\//, "");
  } catch {
    return url;
  }
}

export default {
  getClient,
  publicUrl,
  generateKey,
  putObject,
  thumbUrl,
  keyFromUrl,
  resetOssClient,
  pingOss,
};
