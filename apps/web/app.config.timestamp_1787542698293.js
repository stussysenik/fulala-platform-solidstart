// app.config.ts
import { defineConfig } from "@solidjs/start/config";
import UnoCSS from "unocss/vite";
import baseConfig from "@fulala/config/uno.config";
var app_config_default = defineConfig({
  vite: {
    plugins: [UnoCSS(baseConfig)]
  },
  server: {
    preset: "node-server",
    port: Number(process.env.PORT ?? 3e3)
  }
});
export {
  app_config_default as default
};
