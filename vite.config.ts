// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";

export default defineConfig({
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
  vite: {
    // Allow tunnel hostnames like *.trycloudflare.com to proxy requests to localhost
    server: {
      allowedHosts: true,
    },
    // Pre-bundle animation/3D dependencies up front: discovering them mid-session re-optimises the dep cache
    // and can leave two React copies loaded in dev ("Invalid hook call").
    optimizeDeps: { include: ["gsap", "gsap/ScrollTrigger", "gsap/MorphSVGPlugin", "@gsap/react", "html2canvas", "three"] },
  },
});
