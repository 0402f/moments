import { execFile } from "child_process";
import { promisify } from "util";
import path from "path";
import os from "os";
import fs from "fs";

// ffmpeg-static 自带 ffmpeg 二进制(跨平台), 无需系统安装 ffmpeg
// 注意: dev 环境下能直接定位到 node_modules 里的 ffmpeg.exe
import ffmpegPath from "ffmpeg-static";

const execFileAsync = promisify(execFile);

/**
 * 用 ffmpeg 压缩视频到小体积 MP4 (H.264 / 限宽 720p / crf28 / faststart)
 * - 99MB 级别视频可压到几 MB
 * - 压缩失败(ffmpeg 未就绪 / 超时 / 格式不支持)会抛异常, 由调用方回退到原视频
 */
export async function compressVideo(input: Buffer): Promise<Buffer> {
  if (!ffmpegPath) throw new Error("ffmpeg 二进制不可用");

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "ffmpeg-"));
  const inPath = path.join(tmpDir, "input.bin");
  const outPath = path.join(tmpDir, "output.mp4");
  try {
    fs.writeFileSync(inPath, input);
    await execFileAsync(
      ffmpegPath,
      [
        "-y",
        "-i", inPath,
        "-vf", "scale='min(720,iw)':-2",
        "-c:v", "libx264",
        "-crf", "28",
        "-preset", "veryfast",
        "-c:a", "aac",
        "-b:a", "96k",
        "-movflags", "+faststart",
        outPath,
      ],
      { timeout: 120000, maxBuffer: 10 * 1024 * 1024 }
    );
    return fs.readFileSync(outPath);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}
