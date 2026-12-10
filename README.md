# DROP THE BUG

[Play the public build](https://arvinty.github.io/drop-the-bug/)

A one-minute SQL arcade chase. Find the creature peeking out of a database row, work out which query reads its row, and drive it into the amber decoy. Three misses end the run.

The chase starts with ID filters, then uses visible field values and foreign-key lookups. For an inventory lookup, find the inventory row named in the inner SELECT and follow its order_id to the matching order. Corrupted rows keep their IDs while their contents glow red as **CORRUPTED!**.

## Run locally

Use Node.js 22.12 or later. From this directory, run:

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:5173**. The game opens on the illustrated title screen. **Start Game** starts the sound and ten-second spotlight tutorial. Skip and tutorial expiry both start a fresh campaign. The keyboard shortcuts are **1**, **2** and **3**. Tab and Enter or Space also operate the controls.

**Rehearsed win sequence:** **2 → 1 → 3 → 2 → 1 → DROP**. The chase runs through users.102, orders.201, events.303, orders.202 and events.301 before landing at virus_decoy.901. The last command requires a separate activation and omits the target name. The command deck shows and marks new queries as soon as a read is accepted, then unlocks when it resolves. A miss moves the correct query, replaces both wrong options and flashes the two newly corrupted rows.

To demonstrate failure, press **1 → 3 → 2 → 2** in a fresh run, waiting for each scan to finish. The third input is the hit that takes the virus to orders.201. Retry restores all eighteen rows and keeps your sound preference.

## Production and offline play

```sh
npm run build
npm run preview -- --port 4173
```

Open **http://127.0.0.1:4173**. The GitHub Pages workflow builds the app under the repository path. After a successful first load and service-worker installation, the production cabinet, local fonts, audio, tutorial and campaign can reload offline. Development mode uses Vite's live server. Challenge a friend copies a versioned URL for the current host.

## Supabase setup

The production client can read the published version-two campaign from a project-owned PostgreSQL table. A bundled copy opens the board immediately. A valid response supplies the level for the next run or the opening board if the player is still there. A running campaign keeps its starting definition. Short fictional column values can be changed remotely while the v2 route and row IDs stay fixed for rehearsal.

1. Apply the SQL migrations in order in the designated Supabase project. They create the published level table and its read policy, seed the six-table board, and provision the public **arcade-sprites** bucket.
2. Upload **idle.png**, **walk.png**, **hurt.png**, **attack.png** and **death.png** from **public/media** to the **v2** folder inside **arcade-sprites**. The app downloads and validates the active sprite pack once at startup, then uses it for the virus animations. The bundled sprite pack covers missing files or offline play.
3. Set **VITE_SUPABASE_URL** and **VITE_SUPABASE_PUBLISHABLE_KEY** in **.env.local** for local work or in GitHub Actions repository variables for Pages. Get both values from the project's Connect dialog. The browser needs only the publishable key.
4. Restart the dev server or rebuild the production bundle. The client reads the published version from **arcade_levels**. Missing configuration, unavailable data or an incompatible definition uses the bundled campaign.

For projects without an exposed Data API schema, deploy the included **arcade-level** Edge Function with `supabase functions deploy arcade-level --project-ref YOUR_PROJECT_REF --no-verify-jwt --use-api`. Set **VITE_SUPABASE_LEVEL_TRANSPORT=edge** in the frontend environment. The function serves only the public campaign through a read-only transaction under the anonymous database role. The public GitHub Pages build uses this transport with ConnectSphere.

The visible SQL statements dispatch predefined local game actions. Dropping the decoy removes it from the in-memory run. The hosted services provide the published level and sprite sheets. The game keeps scores within the run and requires no account.

See the [Supabase React quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/reactjs) and [database access guidance](https://supabase.com/docs/guides/database/secure-data).

## Verification

```sh
npm run typecheck
npm test
npm run build
npx playwright install chrome webkit
npm run test:browser
```

The engine tests cover the route, spent options, corruption pairs, reset and the final-drop guard. An embedded PostgreSQL test executes the real migration under both client roles. Client tests exercise the Supabase read boundary. Playwright uses the production preview for desktop and 390 px phone runs, including audio, keyboard focus, hidden query targets, jump endpoints, duplicate inputs, loss, cleanup, reduced motion, offline reload and replay. Mobile WebKit and desktop Chrome are browser-engine tests on the development machine.

[Asset sources, licenses and edits](THIRD_PARTY_ASSETS.md)

