import { defineConfig } from "vite";

export default defineConfig({
  base: "./",
  server: {
    port: 5173,
    strictPort: false,
    host: "127.0.0.1",
    open: true,
  },
  build: {
    target: "es2020",
  },
});
