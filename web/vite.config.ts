import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

const require = createRequire(import.meta.url);
const zipPackage = dirname(require.resolve("@zip.js/zip.js/index-native.js"));
const fonts = ["cinzel", "dm-sans"].map(name =>
  readFileSync(join(import.meta.dirname, "node_modules/@fontsource-variable", name, "LICENSE"), "utf8").trim()
);
fonts.push(
  "PrinceofPersia by Fereydoun Rostam (2010) — https://www.dafont.com/princeofpersia.font\n"
  + "This font is for free distribution and should not be selled."
);
const zipLicense = readFileSync(join(zipPackage, "LICENSE"), "utf8").trim();

export default defineConfig({
  base: "/tlc-achievement-recovery/",
  plugins: [
    react(),
    {
      name: "bundled-licenses",
      apply: "build",
      generateBundle() {
        this.emitFile({ type: "asset", fileName: "fonts-LICENSE.txt", source: fonts.join("\n\n") + "\n" });
        this.emitFile({ type: "asset", fileName: "zip.js-LICENSE.txt", source: zipLicense + "\n" });
      },
    },
    {
      name: "local-processing-policy",
      apply: "build",
      transformIndexHtml() {
        return [{
          tag: "meta",
          attrs: {
            "http-equiv": "Content-Security-Policy",
            content: "default-src 'none'; script-src 'self'; style-src 'self'; worker-src blob:; "
              + "font-src data:; img-src data:; connect-src 'none'; base-uri 'none'; form-action 'none'",
          },
          injectTo: "head-prepend",
        }];
      },
    },
  ],
  publicDir: false,
  build: {
    sourcemap: false,
    license: { fileName: "THIRD-PARTY-NOTICES.md" },
  },
  worker: {
    format: "es",
    rolldownOptions: { output: { banner: `/*! @zip.js/zip.js\n${zipLicense}\n*/` } },
  },
});
