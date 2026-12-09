/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    // 允许 next/image 加载 OSS / CDN 上的图片
    remotePatterns: [
      { protocol: "https", hostname: "**.aliyuncs.com" },
      { protocol: "https", hostname: "**.oss-cn-**.aliyuncs.com" },
    ],
  },
  experimental: {
    // ffmpeg-static 自带 ffmpeg.exe 二进制, 必须设为外部包:
    // 否则会被打包进 .next/server, __dirname 指向错误位置导致找不到二进制
    serverComponentsExternalPackages: ["ffmpeg-static"],
  },
};

export default nextConfig;
