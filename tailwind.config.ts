import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      // 后续个性化主题在此扩展（配色/字体/圆角等）
    },
  },
  plugins: [],
};

export default config;
