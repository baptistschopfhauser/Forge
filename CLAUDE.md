# Forge

PC configurator with compatibility checks and a 3D view. The interface is in German. See [README.md](README.md) for the folder overview.

## Commands

- `npm run dev` starts the app at http://localhost:8080.
- `npm run typecheck` and `npm test` must pass after every change.
- `npm run build:standalone` rebuilds `preview/index.html`, the one-file version used as the live demo. Run it after changing the app or the 3D assets.

## Rules

- `scripts/build-preview.mjs` patches a few lines of the app source by exact text. If one of those lines changes, update the patch too.
- `src/lib/hardware/forge-query-wasm.ts` is the compiled form of `crates/forge-query`. Do not edit it by hand.
- Templates must pass every compatibility check without warnings. `npm test` enforces this.
- For a new version, add an entry at the top of `src/lib/changelog.ts`. The footer reads its number from there.
- Mark estimated dimensions with `guessed`, and link manufacturer figures with `sourceUrl`.
