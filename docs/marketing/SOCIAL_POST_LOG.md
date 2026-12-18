# Social post log

Repository documentation for the marketing work. It is never served by the website (`docs/marketing/*` is also excluded from the Cloudflare production build).

This log records only posts that the owner has confirmed as published. Claude never publishes or schedules posts and never adds a post, date, address or figure that the owner has not confirmed. Anything not confirmed is written as "not recorded". The separate marketing conversation keeps its own ledger; when the owner approves entries from that ledger, copy them here so the two never disagree.

Publication status values per channel: **PLANNED**, **READY FOR MARKETING**, **PUBLISHED** (owner-confirmed), **UNKNOWN** (no confirmed record). A page's website status (LOCAL_ONLY, PENDING_RELEASE, LIVE_VERIFIED) is kept in `docs/MARKETING_RELEASES.md` and is never taken as proof that a post was published.

## Posts

| Post ID | Topic and title | Milestone | Target production URL | Facebook | Instagram | Owner-confirmed evidence | Performance notes (optional) | Campaign notes |
|---|---|---|---|---|---|---|---|---|
| Posts 01 to 05 | Not recorded in this repository | Not recorded | Not recorded | UNKNOWN | UNKNOWN | None in this repository; the marketing ledger may hold them | None | Add them only from owner-approved ledger entries |
| Post 06 | Introduction to MCP: what MCP is, how it works, the Python and C# examples, and the hardware needed to learn it | DEV-AI-01.1 (lesson), with mentions of DEV-AI-01.2 and DEV-AI-01.3 | Not recorded (the live lesson is https://www.aimlquickpath.com/lessons/app-mcp) | PUBLISHED (date not recorded) | PUBLISHED (date not recorded) | Owner statement in the DEV-AI-01.4 request, 2026-12-18: Post 06 was published on Facebook and Instagram | None recorded | First MCP post. Later MCP posts must not repeat its introduction; see "Revised sequence after Post 06" in `docs/MARKETING_RELEASES.md`. Check its hardware wording against the corrected panels (Windows 11 tested; macOS and Linux not tested) |

## Planned posts (not published)

The next MCP posts A to E are planned in `docs/MARKETING_RELEASES.md`. DEV-AI-01.4 posts stay PLANNED until its page row says LIVE_VERIFIED.

## How to add a post

1. Add a row only after the owner confirms the post is live on a channel.
2. Record the date per channel exactly as the owner gives it; otherwise write "date not recorded".
3. Record the post's own address only if the owner supplies it.
4. Performance figures are optional, come only from the owner, and stay general (no private analytics exports in this repository).
