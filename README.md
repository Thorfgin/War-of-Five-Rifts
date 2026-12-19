# War of Five Rifts (Project Riftfall)

Isometrische bullethell-arena in TypeScript, Phaser 3 (`pixelArt: true`) en Vite.

## Snelle start
- `npm install`
- `npm run dev`
- `npm run verify` (`tsc --noEmit && npm run test:report && npm run build`)

## Hit-feedback (T-09B / REQ-12)
- Schade op vijanden en speler: rood (`#ef4444`) met `-x`.
- Toekomstklare hooks in `hitFeedbackSystem.ts` / `HitFeedbackRenderer.ts`: genezing (`+x`, groen `#22c55e`) en schild herladen (`+x`, blauw `#38bdf8`).
- Grondvlak-splash: dynamische kleur via `resolveProjectilePalette(...)` en dubbele ring + grotere radius bij het uitschakelen van een vijand.
