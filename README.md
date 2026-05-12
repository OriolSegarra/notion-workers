# notion-workers — Auto-Logo for CRM Companies

A Notion Worker that auto-sets company page icons in your Notion CRM by fetching the brand logo from [Logo.dev](https://logo.dev). Triggered by a Custom Agent whenever a new company is added (or mentioned).

| Before | After |
|---|---|
| Generic emoji icons on every company page | Real brand logos, automatic, ~30 seconds after each row is added |

Built as a minimal example of the **deterministic-tool + thin-agent** architecture pattern: keep the logic (URL parsing, API call, page update) inside deterministic TypeScript code; let the Custom Agent only handle the "when to fire" + "what arguments to pass" parts.

## How it works

```
┌──────────────────┐                      ┌──────────────────┐
│ Custom Agent     │ ──── pageId + ────► │ setCompanyLogo   │
│ (page added or   │      website         │ tool             │
│  mention trigger)│                      │                  │
└──────────────────┘                      │ 1. parse domain  │
                                          │ 2. build URL     │
                                          │ 3. update page   │
                                          └────────┬─────────┘
                                                   │
                                                   ▼
                                          ┌──────────────────┐
                                          │ Notion page icon │
                                          │ = Logo.dev image │
                                          └──────────────────┘
```

The `setCompanyLogo` tool takes `{ pageId, website }`, strips the domain (handles `https://`, `www.`, trailing paths), and PATCHes the page's external icon URL to:

```
https://img.logo.dev/{domain}?token={LOGO_DEV_TOKEN}&size=256&format=png&retina=true
```

## Setup

1. **Sign up for Logo.dev** → copy your **publishable key** (`pk_…`).
2. **Scaffold this worker locally:**
   ```shell
   mkdir notion-workers && cd notion-workers
   ntn login
   ntn workers new        # accept defaults
   ```
3. **Replace `src/index.ts`** with the code in this repo.
4. **Add the token to `.env`:**
   ```
   LOGO_DEV_TOKEN=pk_your_publishable_key
   ```
5. **Deploy and push secrets** (order matters — see below):
   ```shell
   ntn workers deploy --name logo-auto-setter
   ntn workers env push --yes
   ntn workers deploy
   ```
6. **Create a Custom Agent** in Notion → sidebar → Agents → Create custom agent
   - Trigger: page added (or @-mention) on your Companies database
   - Filter: `Website is not empty`
   - Attach tool: `setCompanyLogo`
   - Instructions (keep minimal — the tool does the work):
     ```
     1. Read the page's "Website" property.
     2. If empty, stop.
     3. Call setCompanyLogo with { pageId, website }.
     4. Don't modify any other property. Run silently.
     ```

## Gotcha worth knowing

- `ntn workers env set` requires `workers.json`, which only exists *after* the first deploy. Order: deploy first → push secrets → redeploy.
- Notion Workers is in alpha; your workspace admin must opt in at `notion.so/?target=ai`.
- `context.notion` inside the tool is pre-authenticated automatically when invoked by a Custom Agent — no internal integration needed.

## Stack

- [@notionhq/workers](https://www.npmjs.com/package/@notionhq/workers) — Notion Workers SDK
- `ntn` CLI — deploy, env management, agent capability discovery
- [Logo.dev](https://logo.dev) — image source

## License

MIT
