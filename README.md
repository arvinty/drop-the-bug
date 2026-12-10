# DROP THE BUG

A one-minute SQL arcade chase. Find the creature peeking out of a database row, match its table and ID to a read command, and drive it into the amber decoy. Three misses end the run.

## Run locally

Use Node.js 22.12 or later. From this directory, run:

```sh
npm ci
npm run dev
```

Open **http://127.0.0.1:5173**. The opening spotlight shows the first tutorial step on every fresh page load. Play starts the sound and ten-second practice round. Skip and tutorial expiry both start a fresh campaign. The keyboard shortcuts are **1**, **2** and **3**. Tab and Enter or Space also operate the controls.

**Rehearsed win sequence:** **2 → 1 → 3 → 2 → 1 → DROP**. The chase runs through users.102, orders.201, events.303, orders.202 and events.301 before landing at virus_decoy.901. The last command requires a separate activation and omits the target name. Each miss replaces the used query and rearranges the remaining options.

To demonstrate failure, press **1 → 3 → 2 → 2** in a fresh run, waiting for each scan to finish. The third input is the hit that takes the virus to orders.201. Retry restores all eighteen rows and keeps your sound preference.

## Production and offline play

```sh
npm run build
npm run preview -- --port 4173
```

Open **http://127.0.0.1:4173**. Deploy the contents of **dist/** at the root of an HTTPS static host. After a successful first load and service-worker installation, the production cabinet, local fonts, audio, tutorial and campaign can reload offline. Development mode uses Vite's live server. Challenge a friend copies a versioned URL for the current host. Use the deployed URL when sharing between devices.

## Supabase setup

The production client can read the published version-two campaign from a project-owned PostgreSQL table. A bundled copy opens the board immediately. A valid response supplies the level for the next run or the opening board if the player is still there. A running campaign keeps its starting definition. Short fictional column values can be changed remotely while the v2 route and row IDs stay fixed for rehearsal.

1. Open the SQL Editor in your designated Supabase project. Apply the migrations in order. The [first migration](supabase/migrations/202612100001_drop_the_bug.sql) creates the table and its read policy. The [second migration](supabase/migrations/202612100002_relational_board.sql) publishes the six-table board.
2. Copy **.env.example** to **.env.local**. Set **VITE_SUPABASE_URL** and **VITE_SUPABASE_PUBLISHABLE_KEY** using the project's Connect dialog. The browser needs only the publishable key.
3. Restart the dev server or rebuild the production bundle. A configured client requests **definition** from **arcade_levels**, filtering by slug, version and published status. Missing configuration, unavailable data or an incompatible definition uses the bundled campaign.

The visible SQL statements dispatch predefined local game actions. Dropping the decoy removes it from the in-memory run. The hosted project receives a level read. The game keeps scores within the run and requires no account.

See the [Supabase React quickstart](https://supabase.com/docs/guides/getting-started/quickstarts/reactjs) and [database access guidance](https://supabase.com/docs/guides/database/secure-data).

## Verification

```sh
npm run typecheck
npm test
npm run build
npx playwright install chrome webkit
npm run test:browser
```

The engine tests cover the route, spent options, corruption pairs, reset and the final-drop guard. An embedded PostgreSQL test executes the real migration under both client roles. Client tests exercise the Supabase read boundary. Playwright uses the production preview for desktop and 390 px phone runs, including audio, focus and target previews, jump endpoints, duplicate inputs, loss, cleanup, reduced motion, offline reload and replay. Mobile WebKit and desktop Chrome are browser-engine tests on the development machine.

[Asset sources, licenses and edits](THIRD_PARTY_ASSETS.md)

