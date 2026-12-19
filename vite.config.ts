import { defineConfig } from "vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import { nitro } from "nitro/vite";
import { english } from "./scripts/translate.mjs";

export default defineConfig(({ command, isPreview }) => ({
  server: { port: 8080, strictPort: true },
  resolve: { tsconfigPaths: true },
  plugins: [
    // The source is German. FORGE_LANG=de shows it untranslated.
    ...(process.env.FORGE_LANG === "de" ? [] : [english]),
    tailwindcss(),
    tanstackStart(),
    ...(command === "build" || isPreview ? [nitro({ preset: "vercel" })] : []),
    viteReact(),
  ],
}));
