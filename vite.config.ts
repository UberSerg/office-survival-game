import { defineConfig } from "vite";
import { autotestApiPlugin } from "./vite.autotest-api";

export default defineConfig({
  base: "./",
  plugins: [autotestApiPlugin()],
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
