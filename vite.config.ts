import path from "path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { SITIO } from "./src/config/sitio"
import { sitio } from "./plugins/sitio"

// https://vite.dev/config/
// La carpeta de publicación (`base`) se define en src/config/sitio.ts: "/" en
// el dominio propio. Las rutas /profesores y /profesores/<slug> necesitan una
// base absoluta; con './' sus recursos se buscarían dentro de esas carpetas.
// El plugin `sitio` arma el <head>, valida los datos y genera una página HTML
// por ruta al compilar (ver plugins/sitio.ts).
export default defineConfig({
  base: SITIO.base,
  plugins: [react(), sitio()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
})
