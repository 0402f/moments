"use client";

import { useRouter } from "next/navigation";
import LoginModal from "@/components/auth/LoginModal";

// 登录页兜底: 直接访问 /login 时, 以弹窗形式展示登录(与全局登录弹窗逻辑一致)
export default function LoginPage() {
  const router = useRouter();
  return <LoginModal open onClose={() => router.push("/")} />;
}
