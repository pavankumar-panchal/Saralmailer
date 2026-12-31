import { defineConfig, loadEnv } from "vite";
import react from "@vitejs/plugin-react";
import { fileURLToPath, URL } from "node:url";

const DEV_VERIFY_PATH = "/api/validate";

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  // Live checks use the public proxy (3 free checks a day) everywhere, localhost included.
  // For unlimited local testing put SARALMAILER_API_KEY and SARALMAILER_API_URL (the full
  // validate endpoint) in .env.local — never committed — and run
  //   VITE_VERIFY_API_URL=/api/validate npm run dev
  // — the dev server then forwards /api/validate to the API and adds the key on the Node side.
  const devKey = command === "serve" ? env.SARALMAILER_API_KEY?.trim() : "";
  const devUpstream = env.SARALMAILER_API_URL ? new URL(env.SARALMAILER_API_URL) : null;
  const devProxy = Boolean(devKey && devUpstream) && env.VITE_VERIFY_API_URL === DEV_VERIFY_PATH;

  return {
    // GitHub Pages serves the site from /<repo>/; the deploy workflow sets VITE_BASE.
    base: process.env.VITE_BASE ?? "/",
    plugins: [react()],
    server: {
      proxy: {
        // the live demo answers only through saralmailer.com, so local running goes through it too
        "/api/demo": { target: "https://saralmailer.com", changeOrigin: true },
        ...(devProxy
          ? {
              [DEV_VERIFY_PATH]: {
                target: devUpstream?.origin,
                changeOrigin: true,
                rewrite: (path: string) => path.replace(DEV_VERIFY_PATH, devUpstream?.pathname ?? ""),
                headers: { "X-API-Key": devKey as string },
              },
            }
          : {}),
      },
    },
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
        // three pages: the public site, users (/app/) and the admin console (/admin/)
        input: {
          main: fileURLToPath(new URL("./index.html", import.meta.url)),
          admin: fileURLToPath(new URL("./admin/index.html", import.meta.url)),
          app: fileURLToPath(new URL("./app/index.html", import.meta.url)),
        },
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
