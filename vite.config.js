import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// IMPORTANTE para GitHub Pages: 'base' debe ser "/<nombre-del-repo>/".
// Si el repo se llama "inmo-plan", deja esto como está. Si cambia, ajústalo.
export default defineConfig({
  plugins: [react()],
  base: "/inmo-plan/",
});
