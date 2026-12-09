"use client";

import { SessionProvider } from "next-auth/react";
import { LoginModalProvider } from "@/components/auth/LoginModalProvider";
import { PostCountsProvider } from "@/components/PostCountsProvider";
import { ToastProvider } from "@/components/ToastProvider";

// 全局会话 Provider, 让客户端组件(点赞/评论/导航)能读取登录态
export default function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <PostCountsProvider>
        <ToastProvider>
          <LoginModalProvider>{children}</LoginModalProvider>
        </ToastProvider>
      </PostCountsProvider>
    </SessionProvider>
  );
}
