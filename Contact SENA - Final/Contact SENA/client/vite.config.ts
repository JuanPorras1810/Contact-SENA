import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Configuración de Vite con proxy al servidor Express
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
      "/uploads": {
        target: "http://localhost:3001",
        changeOrigin: true,
      },
    },
  },
});
