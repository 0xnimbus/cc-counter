import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Proxying /api to the backend during development keeps requests
// same-origin from the browser's perspective, so the auth cookie
// set by the backend is sent back without cross-site cookie issues.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:4000",
        changeOrigin: true,
      },
    },
  },
});
