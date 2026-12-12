
import { defineConfig, loadEnv } from "vite";
import vue from "@vitejs/plugin-vue";
import tailwindcss from "@tailwindcss/vite";
import { fileURLToPath, URL } from "node:url";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  const proxyTarget =
    env.VITE_PROXY_TARGET || "https://sizing-prodigy-canister.ngrok-free.dev";
  const isNgrok = proxyTarget.includes("ngrok");
  const proxyHeaders = isNgrok ? { "ngrok-skip-browser-warning": "true" } : {};

  return {
    plugins: [vue(), tailwindcss()],

    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },

    server: {
      host: "0.0.0.0",

      proxy: {
        "/odoo-api": {
          target: proxyTarget,
          changeOrigin: true,
          secure: proxyTarget.startsWith("https://"),

          headers: proxyHeaders,

          rewrite: (path) => path.replace(/^\/odoo-api/, ""),
        },
      },
    },
  };
});
