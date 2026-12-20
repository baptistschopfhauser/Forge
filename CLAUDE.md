# Forge

PC configurator with compatibility checks and a 3D view. The source texts are German, visitors see the English version by default. See [README.md](README.md) for the folder overview.

## Commands

- `npm run dev` starts the app at http://localhost:8080.
- `npm run typecheck` and `npm test` must pass after every change.
- `npm run build:standalone` builds `preview/site`, the static files of the live demo (English at the top, German in `de/`, not in git, GitHub builds them on push). Run it after changing the app or the 3D assets.

## Rules

- `src/lib/hardware/pages.ts` lists every page with its own address on the live site. `scripts/build-preview.mjs` writes one file per entry, plus `sitemap.xml` and `404.html`. A new route must also be added to `preview/entry.jsx`.
- `src/lib/hardware/forge-query-wasm.ts` is the compiled form of `crates/forge-query`. Do not edit it by hand.
- Templates must pass every compatibility check without warnings. `npm test` enforces this.
- Write interface texts in German and add the English text to `scripts/en.json`. `npm test` lists what is missing or unused. The key is the German text with `{0}` for values, `file.tsx|Text` wins when one word needs two translations.
- For a new version, add an entry at the top of `src/lib/changelog.ts`. The footer reads its number from there.
- Mark estimated dimensions with `guessed`, and link manufacturer figures with `sourceUrl`.
