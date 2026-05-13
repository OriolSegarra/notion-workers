# notion-workers — Auto-Logo for CRM Companies

A Notion Worker that sets company page icons in your CRM by fetching the brand logo from [Logo.dev](https://logo.dev). Triggered by a Notion automation whenever the Website property gets populated or edited.

| Before | After |
|---|---|
| Generic emoji icons on every company page | Real brand logos, automatic, a couple seconds after you save a Website URL |

Originally wired through a Custom Agent + tool. Now uses a webhook capability fired by Notion's automation builder. Simpler trigger, granular condition ("when Website is edited"), no extra API calls.

## How it works

```
┌─────────────────────────────────┐
│ Notion automation on Companies  │
│ Trigger: Website property edited│
│ Action: Send webhook            │
└────────────────┬────────────────┘
                 │ POST with full page payload
                 ▼
┌─────────────────────────────────┐
│ Worker webhook capability       │
│ onCompanyPropertiesUpdated      │
│                                 │
│ 1. read body.data.properties    │
│ 2. parse domain from Website    │
│ 3. build Logo.dev image URL     │
│ 4. PATCH page icon              │
└────────────────┬────────────────┘
                 │
                 ▼
┌─────────────────────────────────┐
│ Notion page icon = brand logo   │
└─────────────────────────────────┘
```

Notion's automation builder POSTs the full page object (properties, icon, parent) in the request body, so the worker never has to re-fetch it. The handler only needs `notion.pages.update` to write the icon.

Logo URL the worker builds:

```
https://img.logo.dev/{domain}?token={LOGO_DEV_TOKEN}&size=800&format=png&theme=auto&fallback=monogram
```

`size=800` is Logo.dev's max. `theme=auto` keeps the logo readable in Notion light and dark mode. `fallback=monogram` returns a letter mark when the domain isn't in the index, so the page never ends up iconless.

The handler preserves user-set custom icons: it only writes the icon when the page has no icon yet, or when the existing icon is already a `logo.dev` URL it owns.

## Setup

1. **Sign up for Logo.dev** and grab your publishable key (`pk_…`).
2. **Create an internal Notion integration** at https://www.notion.so/profile/integrations/internal. Give it access to your Companies database (`Connections` menu on the database → add your integration).
3. **Scaffold the worker:**
   ```shell
   mkdir notion-workers && cd notion-workers
   ntn login
   ntn workers new        # accept defaults
   ```
4. **Replace `src/index.ts`** with the code in this repo.
5. **Deploy once to create `workers.json`:**
   ```shell
   ntn workers deploy --name logo-auto-setter
   ```
6. **Push the secrets:**
   ```shell
   ntn workers env set LOGO_DEV_TOKEN=pk_your_publishable_key
   ntn workers env set NOTION_API_TOKEN=ntn_your_internal_integration_token
   ntn workers deploy
   ```
7. **Get the webhook URL:**
   ```shell
   ntn workers webhooks list
   ```
   Copy the URL for `onCompanyPropertiesUpdated`.
8. **Create the automation in Notion** on your Companies database:
   - Trigger: `Website` property is edited (not "page edited" — see gotcha below).
   - Action: **Send webhook** → paste the URL.
   - Save and enable.
9. **Test** by setting a Website on a Company page. The icon should appear within a few seconds. Check logs with:
   ```shell
   ntn workers runs list --plain | grep onCompanyPropertiesUpdated | head -1 | cut -f1 | xargs -I{} ntn workers runs logs {}
   ```

## Gotchas worth knowing

- **Trigger scope matters.** Set the automation trigger to "Website is edited," not "page edited." The worker updates the page icon, which counts as a page edit. A broad trigger creates a feedback loop and Notion will auto-disable the automation.
- **`NOTION_API_TOKEN` is required.** Webhook capabilities aren't pre-authenticated like tool capabilities. The worker needs an internal-integration token to call `notion.pages.update`.
- **`ntn workers env set` needs `workers.json`,** which only exists after the first deploy. Order: deploy → set env → redeploy.
- **Notion Workers is in alpha.** Your workspace admin needs to opt in at `notion.so/?target=ai`.
- **Auth is URL-only right now.** Anyone who guesses the webhook URL can ping it. Blast radius is a forged page-id update on a page your integration can write to — limited but real. If that matters to you, add an `Authorization: Bearer <secret>` header in the Notion automation and check it at the top of the handler.

## Migrating from the Custom Agent version

If you originally followed the agent-based setup:

1. Replace the `worker.tool("setCompanyLogo", ...)` with the `worker.webhook("onCompanyPropertiesUpdated", ...)` from this repo.
2. Set `NOTION_API_TOKEN` (the agent path didn't need it; the webhook path does).
3. Disable the Custom Agent (or unattach the tool — the key is gone now anyway).
4. Create the Notion automation as described above.

The webhook path is the better default: granular trigger condition, no LLM in the loop deciding when to fire, no agent token cost per company.

## Stack

- [@notionhq/workers](https://www.npmjs.com/package/@notionhq/workers) — Notion Workers SDK
- `ntn` CLI — deploy, env management, webhook URL lookup
- [Logo.dev](https://logo.dev) — image source

## License

MIT
