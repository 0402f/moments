"use client";

import { createContext, useContext, useState } from "react";
import LoginModal from "./LoginModal";

const Ctx = createContext<{
  openLogin: () => void;
  closeLogin: () => void;
}>({ openLogin: () => {}, closeLogin: () => {} });

// 全局登录弹窗: 任意组件调用 openLogin() 弹出, 无需跳转 /login
export function LoginModalProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Ctx.Provider
      value={{ openLogin: () => setOpen(true), closeLogin: () => setOpen(false) }}
    >
      {children}
      <LoginModal open={open} onClose={() => setOpen(false)} />
    </Ctx.Provider>
  );
}

export const useLoginModal = () => useContext(Ctx);
