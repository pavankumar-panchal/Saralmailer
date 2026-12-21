import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

const DEV_VERIFY_PATH = "/api/validate";

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // Live checks use the public proxy (3 free checks a day) everywhere, localhost included.
  // For unlimited local testing put SARALMAILER_API_KEY in .env.local and run
  //   VITE_VERIFY_API_URL=/api/validate npm run dev
  // — the dev server then forwards /api/validate to the API and adds the key on the Node side.
  const devKey = command === "serve" ? env.SARALMAILER_API_KEY?.trim() : "";
  const devProxy = Boolean(devKey) && env.VITE_VERIFY_API_URL === DEV_VERIFY_PATH;

  return {
    // GitHub Pages serves the site from /<repo>/; the deploy workflow sets VITE_BASE.
    base: process.env.VITE_BASE ?? "/",
    plugins: [react()],
    server: devProxy
      ? {
          proxy: {
            [DEV_VERIFY_PATH]: {
              target: "https://relyonmails2.com",
              changeOrigin: true,
              rewrite: (path) =>
                path.replace(
                  DEV_VERIFY_PATH,
                  "/email_validation/api/v1/validate",
                ),
              headers: { "X-API-Key": devKey as string },
            },
          },
        }
      : {},
    resolve: {
      alias: {
        "@": fileURLToPath(new URL("./src", import.meta.url)),
      },
    },
    optimizeDeps: {
      exclude: ["lucide-react"],
    },
    build: {
      target: "es2020",
      rollupOptions: {
        output: {
          // stable vendor chunks: they keep their cache across site deploys
          manualChunks(id) {
            if (!id.includes("node_modules")) return;
            if (
              /[\\/](recharts|d3-[^\\/]+|victory-vendor|decimal\.js-light|es-toolkit|immer|reselect|redux|@reduxjs)[\\/]/.test(
                id,
              )
            )
              return "charts";
            if (/[\\/](framer-motion|motion-dom|motion-utils)[\\/]/.test(id))
              return "motion";
            if (/[\\/](react|react-dom|scheduler)[\\/]/.test(id))
              return "react";
            return "vendor";
          },
        },
      },
    },
  };
});
