import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const raiz = fileURLToPath(new URL("..", import.meta.url));
  const porta = loadEnv(mode, raiz, "PORT").PORT || "3000";
  return {
    plugins: [react()],
    server: { proxy: { "/api": `http://127.0.0.1:${porta}` } },
  };
});
