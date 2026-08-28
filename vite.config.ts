import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Pages 하위 경로 배포를 위해 production base는 고정한다. 개발 서버는 루트 경로를 쓴다.
export default defineConfig(({ mode }) => ({
  plugins: [react()],
  base: mode === "production" ? "/perimeter-area-boundary-studio/" : "/",
}));
