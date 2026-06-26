import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "node:path";

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  // Absolute base (served at the domain root on Azure Static Web Apps). This keeps
  // /assets/* and /demo/* paths correct even on deep-link refreshes (e.g.
  // /workbook/1/analysis), which a relative base ("./") would break.
  base: "/",
  server: {
    port: 5173,
    // No backend: this is a fully static demo served entirely from public/.
  },
  test: {
    globals: true,
    environment: "jsdom",
    setupFiles: "./src/test/setup.ts",
  },
});
