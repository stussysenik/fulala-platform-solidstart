import { defineConfig } from "@solidjs/start/config";
import UnoCSS from "unocss/vite";
import baseConfig from "@fulala/config/uno.config";

export default defineConfig({
  vite: {
    plugins: [UnoCSS(baseConfig) as never],
  },
  server: {
    preset: "node-server",
    port: Number(process.env.PORT ?? 3000),
  },
});
