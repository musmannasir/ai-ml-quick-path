# DEV-AI-01.3 marketing brief: Build your first MCP server in Python

Repository documentation for the marketing work. It is never served by the website. Release status: **LIVE_VERIFIED** (2026-12-18). Social status: READY FOR MARKETING (no dedicated post confirmed; Post 06 mentioned the Python and C# examples). Written 2026-12-17.

- **Content:** a new practical tutorial. It builds a Model Context Protocol (MCP) server in Python with the official MCP Python SDK (`mcp` 2.3.0) inside a pinned virtual environment, then tests it with the SDK's own client. It covers a tool that checks its own input, a structured result, a resource, a prompt, stdio, tool errors against protocol errors, an older-protocol client, security and troubleshooting. It also compares the Python and C# SDKs side by side.
- **Also closed in this milestone:** the Python SDK sample in the lesson "MCP explained" is now run with the SDK client (it was syntax-checked only before).
- **Audience:** Python developers and data people new to MCP; learners who finished the MCP lesson; teams choosing between Python and C# for agent tools.
- **Public URL:** https://www.aimlquickpath.com/tutorials/mcp-server-python (live, verified 2026-12-18).
- **Related live pages:** https://www.aimlquickpath.com/lessons/app-mcp and https://www.aimlquickpath.com/tutorials/mcp-server-csharp (both LIVE_VERIFIED on 2026-12-18).

## Competitive advantages
- The same business example and the same 13 checks in Python and C#, with a comparison table of what differs between the SDKs. Most guides cover one language only.
- Every quoted output comes from a real run; a fresh virtual environment printed the same lines.
- Safe setup for beginners: a virtual environment, a pinned version and a lock file, so nothing changes in the system Python.
- Security first: identity from the host, never from tool arguments; the same answer for "not yours" and "not found".
- No model, GPU, account or paid API needed.

## Keywords (demand not measured)
- Primary: "MCP server Python", "build MCP server Python", "Model Context Protocol Python".
- Long tail: "MCP Python SDK example", "MCP server tutorial Python stdio", "MCPServer tool error", "MCP structured output Python", "MCP Python vs C#", "test MCP server Python client".
- Search-demand evidence: none available (no Keyword Planner account; Google Trends refused automated requests in DEV-AI-01.2). Do not quote volumes.

## Facebook and Instagram hooks (facts from the tested program)
1. "Your first MCP server in Python: about 70 lines, 13 passing checks, no paid API."
2. "One `print()` can break a stdio MCP server. Here is why." (standard output carries only protocol messages)
3. "Raise `ToolError`, not `ValueError`: only one of them reaches the model." (other exceptions are reported only as "Error executing tool")
4. "Same server in Python and C#. Same answers. Different error messages." (the comparison table)
5. "Never let the model tell your tool who the user is."

## Suggested Facebook caption
Want your own tools inside AI assistants and code editors? Our free step-by-step tutorial builds a Model Context Protocol (MCP) server in Python with the official SDK: a tool that checks its input, a structured result, a resource, a prompt, and a real client test with 13 passing checks. It installs safely in a virtual environment, was tested on an ordinary Windows laptop with no GPU, and needs no paid API. Prefer .NET? The same server is also built in C#, with a side-by-side comparison. Link: https://www.aimlquickpath.com/tutorials/mcp-server-python

## Instagram carousel (6 slides, 1080x1080)
| Slide | Text | Alt text |
|---|---|---|
| 1 | "Build your first MCP server in Python" | Title card: "Build your first MCP server in Python" with a small Python logo-free code icon. |
| 2 | "1. Install the SDK in a venv: mcp==2.3.0" | A terminal box showing three commands: create a virtual environment, install requirements, run the test client. |
| 3 | "2. A tool is a function with @mcp.tool()" | A short code card: a function get_order_status with a type hint and a docstring. |
| 4 | "3. ToolError = a message the model can read" | Two boxes: ToolError leads to "is_error true, message shown"; any other exception leads to "Error executing tool". |
| 5 | "4. Test with the real SDK client: 13 checks" | A checklist of 13 ticked lines: connect, tools, schema, calls, errors, resource, prompt, shutdown, older protocol. |
| 6 | "Python or C#? Same protocol, both work" | A two-column card comparing the Python and C# ways to declare a tool and return an error. |

## Reel ideas (20 to 40 seconds)
- Screen recording: run `.venv\Scripts\python test_client.py` and let the 13 PASS lines appear; caption "No model, no API key".
- Split screen: the Python and C# test clients run side by side and end with "All checks passed."
- "The print() trap": add a print to the server, show the client failing, remove it, show the pass. (Record only from the local preview or the live page after release.)

## Visuals on the page
- Two flow diagrams (what the test checks; one tool call through the server), an animated story with three scenarios (valid order, bad input, missing argument) and the "Can I run this on my laptop?" panel.
- The MCP simulation in the lesson is linked, not repeated.

## Code verification status (real runs, 2026-12-17)
- Python: `test_client.py` ran with the official SDK client, 13 of 13 checks passed; two runs and a run from a fresh virtual environment were identical; the quoted output is compared automatically by `npm run verify:code`.
- C#: the companion tutorial (DEV-AI-01.2) was built and run, 13 of 13 checks passed; business results match the Python run.
- Lesson sample: the MCP lesson's Python SDK server was started with the SDK client and answered one valid and one refused call.

## CPU, GPU, RAM and VRAM learning points
- Needs no GPU or VRAM. Tested on Windows 11, Intel Core i5-1135G7, 31.7 GB RAM, no NVIDIA GPU; macOS and Linux not tested.
- The install downloads about 30 packages once; after that it works offline.
- The message: an MCP server exchanges messages, the model runs elsewhere and has its own memory needs.

## Growth recommendations
- Run a combined **"MCP in Python and C#" campaign**: week 1 the lesson (what MCP is), week 2 the C# tutorial, week 3 the Python tutorial, week 4 the comparison table as a carousel. Each post links to the other language.
- Answer real questions in developer communities about Python MCP setup errors (`ModuleNotFoundError`, stdout corruption) with a short answer and the tutorial link, once live.
- Offer the comparison table as a saveable image post; tables are often saved and shared.
- After release, check the Search Console queries for "mcp python" after four weeks and adjust the title if impressions come without clicks (private figures stay out of the repository).

## Claude's additional organic marketing suggestions
- A short "MCP security checklist" cheat-sheet post drawn from both tutorials.
- A follow-up tutorial on Streamable HTTP with authorization, which both tutorials mention but do not test.
- A combined Python and C# MCP video walk-through for YouTube, reusing the animated story.

**Release candidate (DEV-AI-REL-01A, 2026-12-17):** this page is part of the MCP Foundations release candidate. Its status is PENDING_RELEASE since 2026-12-17 (DEV-AI-REL-01B, draft pull request; LOCAL_ONLY before): approved for the next release, not publicly available; do not link to it until the release row in docs/MARKETING_RELEASES.md says LIVE_VERIFIED. The joint campaign for the three MCP pages is in that file under "MCP Foundations campaign".

**Intended release date (DEV-AI-REL-01C, 2026-12-18):** the owner chose 18 December 2026. The publication date 2026-12-18 is set in `src/data/page-dates.mjs` on the release branch (pull request 29); the content date stays 2026-12-17. Verified locally on 2026-12-18: the release-date gate (`RELEASE=1 npm run test:dates`) and the Cloudflare-equivalent build (`WORKERS_CI=1`, `SITE_URL` set) pass; the page shows "published 18 December 2026" and "content last changed 17 December 2026", matching its structured data; its canonical address and sitemap entry are correct; static checks, link audit, 228 of 228 Edge browser checks, the layout test (1159 page loads, 0 problems) and the package checks (59) pass. Status stays PENDING_RELEASE (not publicly available) until the live address is checked after the production deployment. If the deployment happens on a later day, the publication date is changed first.

**Production release (DEV-AI-REL-01D, 2026-12-18): LIVE_VERIFIED.** Released on 2026-12-18 with pull request 29 (merge commit 48f09b6), Cloudflare build 05e31b30-b4ad-4c72-b1e2-83fc945f3e0a, Worker version 3f302cde-97cf-45a9-ac7c-83be16ade5b9 (100% of traffic). Checked on the live site the same day: https://www.aimlquickpath.com/tutorials/mcp-server-python answers HTTP 200 with a self-referencing canonical tag, one H1, no noindex, "Published on this site 18 December 2026" and "Content last changed 17 December 2026" matching `datePublished`, `dateModified` and the sitemap `lastmod`, a sitemap entry and an llms.txt entry; it renders without errors in Microsoft Edge in light and dark themes at 1440 and 390 px. Posts may now link to it.

## Ready for marketing (DEV-AI-REL-01F, 2026-12-18)

**Campaign status: READY FOR MARKETING.** Page status LIVE_VERIFIED since 2026-12-18. Verified address: https://www.aimlquickpath.com/tutorials/mcp-server-python. Release: pull request 29, merge commit 48f09b6, Cloudflare build 05e31b30-b4ad-4c72-b1e2-83fc945f3e0a, Worker version 3f302cde-97cf-45a9-ac7c-83be16ade5b9, deployment a8bfb8bc-eaad-41d9-a298-b5604c71c541. The keywords, hooks, carousel with alt text, reel ideas and Claude's additional organic marketing suggestions above remain valid.

**Hardware learning points (from the page's hardware panel)**
- The page's panel says: CPU only, yes (Python 3.10 or newer; measured on Windows 11 only). No model, no paid API and no GPU are needed.
- Installing the SDK downloads about 30 packages (mcp 2.3.0 in a pinned virtual environment), so it needs internet access once.
- Tested on Windows 11, Intel Core i5-1135G7, 31.7 GB RAM, Intel Iris Xe graphics, no NVIDIA GPU, Python 3.12.10 (2026-12-17).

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
- **Next distinct angle for this page:** "Raise `ToolError`, not `ValueError`: only one of them reaches the model", as a carousel. The other shared hooks belong to other posts; see "Revised sequence after Post 06" in `docs/MARKETING_RELEASES.md`.
- **Hardware wording:** Corrected in DEV-AI-01.4 (2026-12-18, PENDING_RELEASE since 2026-12-18 in DEV-AI-REL-02A/02B, not yet live): tested on Windows 11 only; macOS and Linux are expected to work but were not tested. The live page still shows the older panel until then; posts must use this corrected wording.
- **Removed:** the phrases "any laptop" and "any CPU", which the test evidence does not support, and the instructions written before the release (placeholder links and "use until release" addresses). The dated release paragraphs above are kept as history.
