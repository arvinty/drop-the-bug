# DROP THE BUG

Use Vite, React and strict TypeScript. Run commands from this directory.

Keep the versioned campaign in src/level.json and its published migration seed in sync. Keep turn decisions in src/engine.ts and animation timing in the UI. Bundle playable media locally and update THIRD_PARTY_ASSETS.md for asset changes.

Run npm run typecheck, npm test, npm run build and npm run test:browser after changing the game loop. The browser suite runs against the production preview.

