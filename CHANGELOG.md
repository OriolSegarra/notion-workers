# Changelog

All notable changes to this project are documented here.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [2.0.0] — 2026-05-13

Switched from a Custom Agent trigger to a Notion automation webhook. Simpler trigger, granular condition, no LLM in the loop.

### Changed
- Replaced the `setCompanyLogo` tool capability with the `onCompanyPropertiesUpdated` webhook capability.
- Read the page data directly from the webhook payload instead of re-fetching via `notion.pages.retrieve`.
- Bumped the Logo.dev image to max resolution: `size=800` (from 256), added `theme=auto` for dark-mode legibility and `fallback=monogram` so unknown domains still get an icon.

### Added
- `NOTION_API_TOKEN` requirement. Webhook capabilities aren't pre-authenticated like tools; you need an internal integration token to call `notion.pages.update`.
- "Preserve custom icons" guard: the worker only writes an icon when the page has none or when the existing icon is already a `logo.dev` URL it owns.
- Migration section in the README for readers coming from v1.

### Removed
- The Custom Agent trigger path. The agent + tool architecture still works in principle but is no longer the recommended setup.

### Notes
- Set the Notion automation trigger to "Website is edited," not "page edited." Updating the icon counts as a page edit and creates a feedback loop that Notion will auto-disable.
- The webhook URL is publicly addressable. If you care about forged requests, add an `Authorization` header in the Notion automation and check it in the handler.

## [1.0.1] — 2026-05-09

### Fixed
- Normalize `pageId` before calling `notion.pages.update` so notion.so URLs and dashed UUIDs both work.

## [1.0.0] — 2026-05-09

### Added
- Initial release: `setCompanyLogo` tool capability triggered by a Custom Agent on the Companies database.
- Logo.dev integration with `LOGO_DEV_TOKEN`.
- README with setup instructions and architecture overview.
