# DEV-AI-01.2 marketing brief: Build your first MCP server in C# and .NET

Status: written 2026-12-17 as a draft for owner review. Release status **LIVE_VERIFIED** (2026-12-18). Social status: READY FOR MARKETING (no dedicated post confirmed; Post 06 mentioned the Python and C# examples).

- **Content:** new practical tutorial. A C# MCP server built with the official SDK (`ModelContextProtocol` 2.4.1): a tool that validates its own input, a tool with a structured result, a resource, a prompt, stdio transport, and a real MCP client test of 13 checks.
- **Canonical URL:** https://www.aimlquickpath.com/tutorials/mcp-server-csharp (live, verified 2026-12-18).
- **Related live pages:** https://www.aimlquickpath.com/lessons/app-mcp and https://www.aimlquickpath.com/tutorials/mcp-server-python (both LIVE_VERIFIED on 2026-12-18).
- **Audience:** .NET developers who want their own tools inside AI apps (code editors, chat assistants, agents); beginners who know basic C#.

## Competitive advantages
- Uses the newest MCP revision (2026-07-28) and proves compatibility with the older 2025-11-25 handshake in the same test run.
- A real SDK client tests the server: discovery, valid calls, invalid input, a missing argument, an unknown tool, resources, prompts and clean shutdown.
- Teaches the details that break real servers: logs must not go to standard output, the SDK does not enforce input rules, and only `McpException` messages reach the model.
- Security from the start: the signed-in customer comes from the host, never from the model; "not yours" and "not found" give the same answer.
- Free, no account, no paid API; tested on a laptop CPU (Windows 11) with no GPU.

## Keywords (demand not measured)
- Primary: MCP server C#; build MCP server .NET.
- Long tail: ModelContextProtocol NuGet tutorial; C# MCP server example; MCP stdio server .NET; McpServerTool attribute example; MCP tool error McpException; MCP client test C#; MCP resources and prompts C#; MCP 2026-07-28 C#.
- Search-demand evidence: none available (no Keyword Planner account; Google Trends refused automated requests). Do not quote volumes.

## Facebook and Instagram hooks (facts from the tested program)
1. "Your first MCP server in C#: one tool, 13 passing checks, no paid API."
2. "One `Console.WriteLine` can break a stdio MCP server. Here is why." (stdout carries only protocol messages)
3. "`[Required]` does not protect your MCP tool. Check the input yourself." (the SDK documentation says annotations are not enforced at run time)
4. "Never let the model tell your tool who the user is."
5. "Same server, two protocol versions: 2026-07-28 and the older handshake both pass."

## Suggested Facebook caption
Want your own tools inside AI assistants and code editors? Our free step-by-step tutorial builds a Model Context Protocol (MCP) server in C# with the official .NET SDK: a tool that checks its input, a resource, a prompt, and a real client test with 13 passing checks. It was tested on an ordinary Windows laptop with no GPU and needs no paid API. Link: https://www.aimlquickpath.com/tutorials/mcp-server-csharp

## Instagram carousel (6 slides, 1080x1080)
| Slide | Text | Alt text |
|---|---|---|
| 1 | Build an MCP server in C# | Title card reading "Build an MCP server in C#" with a small .NET-style code bracket icon. |
| 2 | 4 parts: tool, structured tool, resource, prompt | Four labelled boxes: get_order_status, list_my_orders, returns_policy, explain_order. |
| 3 | stdout is for MCP messages only | A terminal split in two: standard output with JSON lines, standard error with log lines. |
| 4 | Tool error or protocol error? | Two result cards: "isError: true, orderId must look like A-1234" and "-32602 Unknown tool: delete_order". |
| 5 | 13 of 13 checks passed | A checklist of the test client's checks, all ticked, ending with "older protocol client". |
| 6 | Free tutorial, tested code | Closing card with the site name and "Link in bio". |

Caption: Step by step: a C# MCP server with the official SDK, input validation, tool errors, a resource and a prompt, tested by a real MCP client. Free, no paid API. Link in bio.

## Reel ideas (20 to 40 seconds)
- Screen recording: `dotnet run` and the 13 PASS lines appearing, then one zoom on the "missing argument" line with the voice-over "your exception details stay hidden unless you throw McpException".
- Typing one raw `tools/call` line into the server and the JSON reply coming back.

## Visuals on the page
Flow diagram of the test client's checks, flow diagram of one tool call through the SDK, an animated story with three scenarios (valid order, bad input, unknown tool), the "Can I run this on my laptop?" panel, and a link to the MCP lesson's interactive simulation.

## Code verification status (real runs, 2026-12-17)
- C# project `examples/mcp-server-csharp`: built and run with .NET SDK 10.0.400; all 13 client checks passed; also run from a clean folder with the tutorial's setup commands.
- Raw `server/discover` and `tools/call` replies: run by hand once.
- Python: no Python code in this tutorial. Its Python companion (DEV-AI-01.3, built 2026-12-17) passed the same 13 checks with the official Python SDK; the two tutorials now link to each other.

## CPU, GPU, RAM and VRAM learning points
- An MCP server only exchanges messages: it ran on a laptop CPU with no GPU and no VRAM.
- The first build downloads NuGet packages once.
- The AI app that uses the server runs a model separately; its RAM or VRAM needs come from the model.

## Growth recommendations
- Publish the C# tutorial together with the MCP lesson as a two-part series; share the lesson first (concepts), then the tutorial (hands-on) a few days later.
- Target .NET communities with the "stdout breaks your server" and "annotations are not enforced" hooks: concrete, surprising and useful.
- When DEV-AI-01.3 (Python) is live, run a "same server, two languages" comparison post.

## Claude's additional organic marketing suggestions
- A short "MCP server checklist" graphic from the security checklist.
- A troubleshooting carousel from the page's troubleshooting table.

**Release candidate (DEV-AI-REL-01A, 2026-12-17):** this page is part of the MCP Foundations release candidate. Its status is PENDING_RELEASE since 2026-12-17 (DEV-AI-REL-01B, draft pull request; LOCAL_ONLY before): approved for the next release, not publicly available; do not link to it until the release row in docs/MARKETING_RELEASES.md says LIVE_VERIFIED. The joint campaign for the three MCP pages is in that file under "MCP Foundations campaign".

**Intended release date (DEV-AI-REL-01C, 2026-12-18):** the owner chose 18 December 2026. The publication date 2026-12-18 is set in `src/data/page-dates.mjs` on the release branch (pull request 29); the content date stays 2026-12-17. Verified locally on 2026-12-18: the release-date gate (`RELEASE=1 npm run test:dates`) and the Cloudflare-equivalent build (`WORKERS_CI=1`, `SITE_URL` set) pass; the page shows "published 18 December 2026" and "content last changed 17 December 2026", matching its structured data; its canonical address and sitemap entry are correct; static checks, link audit, 228 of 228 Edge browser checks, the layout test (1159 page loads, 0 problems) and the package checks (59) pass. Status stays PENDING_RELEASE (not publicly available) until the live address is checked after the production deployment. If the deployment happens on a later day, the publication date is changed first.

**Production release (DEV-AI-REL-01D, 2026-12-18): LIVE_VERIFIED.** Released on 2026-12-18 with pull request 29 (merge commit 48f09b6), Cloudflare build 05e31b30-b4ad-4c72-b1e2-83fc945f3e0a, Worker version 3f302cde-97cf-45a9-ac7c-83be16ade5b9 (100% of traffic). Checked on the live site the same day: https://www.aimlquickpath.com/tutorials/mcp-server-csharp answers HTTP 200 with a self-referencing canonical tag, one H1, no noindex, "Published on this site 18 December 2026" and "Content last changed 17 December 2026" matching `datePublished`, `dateModified` and the sitemap `lastmod`, a sitemap entry and an llms.txt entry; it renders without errors in Microsoft Edge in light and dark themes at 1440 and 390 px. Posts may now link to it.

## Ready for marketing (DEV-AI-REL-01F, 2026-12-18)

**Campaign status: READY FOR MARKETING.** Page status LIVE_VERIFIED since 2026-12-18. Verified address: https://www.aimlquickpath.com/tutorials/mcp-server-csharp. Release: pull request 29, merge commit 48f09b6, Cloudflare build 05e31b30-b4ad-4c72-b1e2-83fc945f3e0a, Worker version 3f302cde-97cf-45a9-ac7c-83be16ade5b9, deployment a8bfb8bc-eaad-41d9-a298-b5604c71c541. The keywords, hooks, carousel with alt text, reel ideas and Claude's additional organic marketing suggestions above remain valid.

**Hardware learning points (from the page's hardware panel)**
- The page's panel says: CPU only, yes (the .NET 10 SDK; measured on Windows 11). No model, no paid API and no GPU are needed.
- The first build downloads the NuGet packages once (ModelContextProtocol 2.4.1), so it needs internet access once.
- Tested on Windows 11, Intel Core i5-1135G7, 31.7 GB RAM, Intel Iris Xe graphics, no NVIDIA GPU (2026-12-17).

**Known limitations (say nothing that contradicts them)**
- Streamable HTTP is explained but was not run; the tested transport is stdio.
- Tested on Windows only; macOS and Linux were not run.
- No manual screen-reader session has been run; automated accessibility-tree checks passed in light and dark themes.
- Browsers: Microsoft Edge and Google Chrome are tested automatically; Firefox is checked by screenshots only and Safari is untested.
- Search demand for the keywords was not measured; do not quote volumes, reach or rankings.
- The order data in every example, simulation and image is made up; say so in captions and alt text.

**Posting rules:** link only to the verified address above; post images only after owner approval; no paid promotion (none is approved); no AdSense or advertising claims; every number in a post must come from the page or its tested run.

## Corrections and social status (DEV-AI-01.4, 2026-12-18)

- **Social status:** READY FOR MARKETING. No dedicated post is confirmed; Post 06 mentioned the Python and C# examples. Published posts are recorded only in `docs/marketing/SOCIAL_POST_LOG.md`, and only when the owner confirms them.
- **Next distinct angle for this page:** "`[Required]` does not protect your MCP tool: check the input yourself", as a Reel of the C# test run. The other shared hooks belong to other posts; see "Revised sequence after Post 06" in `docs/MARKETING_RELEASES.md`.
- **Hardware wording:** Corrected in DEV-AI-01.4 (2026-12-18, PENDING_RELEASE since 2026-12-18 in DEV-AI-REL-02A/02B, not yet live): tested on Windows 11 only; macOS and Linux are expected to work but were not tested. The live page still shows the older panel until then; posts must use this corrected wording.
- **Removed:** the phrases "any laptop" and "any CPU", which the test evidence does not support, and the instructions written before the release (placeholder links and "use until release" addresses). The dated release paragraphs above are kept as history.
