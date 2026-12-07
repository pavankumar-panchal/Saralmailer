import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

const DEV_VERIFY_PATH = "/api/validate";

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // Local live checks: `npm run dev` forwards /api/validate to the SaralMailer API and adds the
  // key on the Node side (never in the browser bundle). Put SARALMAILER_API_KEY in .env.local.
  const devKey = command === "serve" ? env.SARALMAILER_API_KEY?.trim() : "";
  const devProxy = Boolean(devKey) && !env.VITE_VERIFY_API_URL;

  return {
    // GitHub Pages serves the site from /<repo>/; the deploy workflow sets VITE_BASE.
    base: process.env.VITE_BASE ?? "/",
    plugins: [react()],
    define: devProxy
      ? {
          "import.meta.env.VITE_VERIFY_API_URL":
            JSON.stringify(DEV_VERIFY_PATH),
        }
      : {},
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
