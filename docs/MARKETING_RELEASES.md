# Marketing releases index

The marketing work reads this file. One row per content milestone; each brief holds the details. Repository documentation only: it is never served by the website.

Status values: **LOCAL_ONLY** (built and tested locally, not published), **PENDING_RELEASE** (approved for the next production release), **LIVE_VERIFIED** (published, and the live address was checked on the date given). Search volumes are never invented; briefs say "not measured" when no data exists.

| Milestone | Completed | Title and summary | Brief | Proposed canonical URL | Status | Production check | Priority | Campaign ideas |
|---|---|---|---|---|---|---|---|---|
| DEV-AI-01.1 | 2026-12-17 | **MCP explained: architecture, messages and errors.** New lesson: host, client and server; tools, resources and prompts; the 2026-07-28 request flow; tool errors against protocol errors; Python and C# twin examples; simulation with five scenarios. | [docs/marketing/DEV_AI_01_1_MARKETING_BRIEF.md](marketing/DEV_AI_01_1_MARKETING_BRIEF.md) | https://www.aimlquickpath.com/lessons/app-mcp | PENDING_RELEASE (not publicly available) | Not published | High (MCP is priority cluster 3) | "Two kinds of error" carousel; simulation Reel; series opener with DEV-AI-01.2 |
| DEV-AI-01.2 | 2026-12-17 | **Build your first MCP server in C# and .NET.** New tutorial: official SDK 2.4.1, validated tool, structured result, resource, prompt, stdio, real client test (13 of 13 checks passed), older-protocol compatibility. | [docs/marketing/DEV_AI_01_2_MARKETING_BRIEF.md](marketing/DEV_AI_01_2_MARKETING_BRIEF.md) | https://www.aimlquickpath.com/tutorials/mcp-server-csharp | PENDING_RELEASE (not publicly available) | Not published | High (.NET audience, hands-on) | "13 checks passed" Reel; "stdout breaks your server" hook; part 2 of the MCP series |
| DEV-AI-01.3 | 2026-12-17 | **Build your first MCP server in Python.** New tutorial: official MCP Python SDK 2.3.0 in a pinned virtual environment, validated tool, structured result, resource, prompt, stdio, real SDK client test (13 of 13 checks passed), older-protocol compatibility, Python and C# comparison. Also: the MCP lesson's Python sample now runs. | [docs/marketing/DEV_AI_01_3_MARKETING_BRIEF.md](marketing/DEV_AI_01_3_MARKETING_BRIEF.md) | https://www.aimlquickpath.com/tutorials/mcp-server-python | PENDING_RELEASE (not publicly available) | Not published | High (Python audience, hands-on) | Combined "MCP in Python and C#" campaign; "print() breaks stdio" hook; comparison-table carousel |
| DEV-AI-REL-01A | 2026-12-17 | **MCP Foundations release candidate.** Bundles DEV-AI-01.1, 01.2 and 01.3 with the global UI fixes, the hardware panel and the layout tests. All local gates pass; the three new pages stay unpublished (publication date pending) until the owner approves the production release. | This file, section "MCP Foundations campaign" | The three URLs above | PENDING_RELEASE (approved 2026-12-17; draft PR prepared in DEV-AI-REL-01B; not publicly available) | Not published | High | Three-part MCP series; see the campaign below |
| DEV-AI-REL-01C | 2026-12-18 | **Publication dates set for the intended release day, 18 December 2026.** The three MCP pages get `published: 2026-12-18` on the release branch (pull request 29); content dates stay 2026-12-17. Release-date gate, Cloudflare-equivalent build, static and SEO checks, 228 of 228 Edge browser checks, layout test and package checks pass locally. Not merged and not deployed. | Each brief, section "Intended release date" | The three URLs above | PENDING_RELEASE (intended release 2026-12-18; not publicly available until production is verified) | Not published | High | Unchanged; post only after LIVE_VERIFIED |

## MCP Foundations campaign (release candidate, not yet live)

Prepared 2026-12-17 for DEV-AI-REL-01A. Use it only after the three pages are LIVE_VERIFIED. No search volumes or reach figures are claimed.

- **Story:** one made-up order shop taught three ways. The lesson explains what MCP is and the two kinds of error; the C# tutorial and the Python tutorial each build the same server with the official SDK and pass the same 13 client checks.
- **Sequence (one post per step, about a week apart):**
  1. Lesson: "Two kinds of error, two fixes" carousel and the simulation Reel. Link: /lessons/app-mcp.
  2. C# tutorial: "13 checks passed" Reel and the "logs to stderr, never stdout" hook. Link: /tutorials/mcp-server-csharp.
  3. Python tutorial: "print() breaks stdio" hook and the Python against C# comparison carousel. Link: /tutorials/mcp-server-python.
  4. Wrap-up post: "MCP Foundations: one lesson, two tutorials, same results in Python and C#", linking the lesson as the start.
- **Audience split:** .NET developers get step 2 first; Python developers get step 3 first; beginners start at step 1.
- **Shared facts allowed in every post:** official SDKs (C# ModelContextProtocol 2.4.1, Python mcp 2.3.0); 13 of 13 checks in both; no paid API, no account, no GPU; protocol revision 2026-07-28 with the older handshake still answered. Streamable HTTP is explained but was not run: do not claim it was.
- **Alt text rule:** every image describes what it shows, including that the order data is made up.
- **Before posting:** run the smoke test in docs/DEV_AI_REL_01A_RELEASE_PLAN.md (HTTP 200, canonical tag, publication date shown) and change the three rows to LIVE_VERIFIED with the date.

**Promotion rule:** marketing posts, and the separate marketing conversation that prepares them, promote only pages whose row says LIVE_VERIFIED. Until then the MCP pages are not mentioned or linked; posts may link only to verified production pages such as https://www.aimlquickpath.com/lessons/app-frameworks.

## How to update
- Add a row when a content milestone is completed, with its brief in `docs/marketing/DEV_AI_<id>_MARKETING_BRIEF.md`.
- Change the status to PENDING_RELEASE only after the owner approves the release, and to LIVE_VERIFIED only after the live address has been opened and checked; record the date and the evidence (for example "HTTP 200 and canonical tag checked").
