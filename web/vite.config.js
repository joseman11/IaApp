import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Se cargan en diferido: prepararlas de entrada evita que Vite recargue con dos copias de React.
  optimizeDeps: {
    include: ["three", "@react-three/fiber", "motion/react", "react-router-dom"],
  },
  server: {
    proxy: {
      "/api": "http://127.0.0.1:8000",
    },
  },
});
