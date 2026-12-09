import type { Metadata } from "next";
import "./globals.css";
import Providers from "./providers";
import AppShell from "@/components/AppShell";
import { getSiteProfile } from "@/lib/site";
import { normalizeTheme } from "@/lib/themes";

export const metadata: Metadata = {
  title: "此刻",
  description: "一个人的生活记录站",
};

// 全站动态渲染: 主题/资料/地图数据来自数据库, 避免构建期固化成静态页
export const dynamic = "force-dynamic";

// 服务端读取站点主题并直接落在 <html data-theme>, 首屏无闪烁
export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  let theme = "aurora";
  try {
    const profile = await getSiteProfile();
    theme = normalizeTheme(profile.theme);
  } catch {
    theme = "aurora";
  }

  return (
    <html lang="zh-CN" data-theme={theme} suppressHydrationWarning>
      <head>
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover"
        />
        <link rel="preconnect" href="https://cdn.jsdelivr.net" />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/lxgw-wenkai-webfont@1.7.0/lxgwwenkai-regular.css"
        />
        <link
          rel="stylesheet"
          href="https://cdn.jsdelivr.net/npm/lxgw-wenkai-webfont@1.7.0/lxgwwenkai-bold.css"
        />
      </head>
      <body>
        <Providers>
          <AppShell>{children}</AppShell>
        </Providers>
      </body>
    </html>
  );
}
