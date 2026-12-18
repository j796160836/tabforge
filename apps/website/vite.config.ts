import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Served from GitHub Pages at https://j796160836.github.io/tabforge/.
export default defineConfig({
  base: "/tabforge/",
  plugins: [react()],
  server: { port: 1430 },
  preview: { port: 1431 },
});
