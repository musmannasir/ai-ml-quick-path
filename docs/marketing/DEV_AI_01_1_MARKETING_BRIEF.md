# DEV-AI-01.1 marketing brief: MCP explained (Facebook and Instagram)

Status: written 2026-12-17 as a draft for owner review. Social status since 2026-12-18: PARTIALLY_PUBLISHED (Post 06, owner-confirmed; see the section at the end).

- **Topic:** MCP (Model Context Protocol) architecture and fundamentals.
- **Page:** https://www.aimlquickpath.com/lessons/app-mcp is live (LIVE_VERIFIED on 2026-12-18). Posts link to it directly.
- **Audience:** beginners and developers (Python or .NET) who want AI apps that call tools.
- **Search data:** no search volumes or keyword difficulty scores were measured: Keyword Planner is not available and Google Trends refused requests. The keywords below are topic phrases, not measured demand.

## SEO keywords (unverified demand)
MCP explained, Model Context Protocol tutorial, MCP server Python, MCP server C#, MCP vs function calling, MCP vs A2A, JSON-RPC errors, MCP security basics.

## Educational hooks (all facts are from the lesson and its tested examples)
1. "Your AI model can only write text. MCP is how it checks an order." (host, client and server in one picture)
2. "One tool server, many AI apps: write the tool once." (reuse across chat app, editor and agent)
3. "Two kinds of error, two different fixes." A tool error (`isError: true`) goes back to the model. A protocol error (`-32602`) is for your code.
4. "In MCP's newest revision there is no handshake: every request carries its own version." (2026-07-28; the server keeps no session)
5. "Never let the model tell your tool who the user is." (identity comes from the sign-in)

## Facebook post (draft)
How does an AI assistant check an order, read a file or open a ticket? Through tools, and MCP (Model Context Protocol) is the open standard that connects AI apps to them. Our free lesson walks through one real exchange message by message, shows the two kinds of error, and has a Python program and a C# program that print exactly the same messages. No account and no paid API needed. Link: (the live address above)

## Instagram carousel (6 slides, 1080x1080)
| Slide | Text on the slide | Alt text |
|---|---|---|
| 1 | MCP explained in 5 slides | Title card reading "MCP explained in 5 slides" on a plain background. |
| 2 | Host, client, server: who does what | Diagram: a host app holding a model and two clients, each client connected to one server, each server connected to one service. |
| 3 | discover, list, call, result | Four arrows between an app and a server labelled server/discover, tools/list, tools/call and result. |
| 4 | Tool error or protocol error? | Two cards: "isError: true, the model can fix it" and "error -32602, your code handles it". |
| 5 | Identity comes from the sign-in, never from the model | A tool refusing order A-2002 because it belongs to another customer. Made-up data. |
| 6 | Free lesson with Python and C# | Closing card with the site name and "Link in bio". |

Caption: Learn MCP message by message: host, client and server, the 2026-07-28 request flow, and the two kinds of error. Free lesson with tested Python and C# examples. Link in bio.

## Reel (20 to 30 seconds)
Screen recording of the lesson's simulation: press "Next message" through the version-retry case, then the refusal case. Voice-over: "The client asks for a version the server does not know. The server lists what it supports. The client retries. Then the tool refuses another customer's order, and the model explains it." Cover text: "MCP in 30 seconds".

## Rules
No invented numbers or reach claims, no screenshots from other sites, and images only after owner approval.

## Additional sections (added 2026-12-17 for the marketing release index)

**Release status:** LIVE_VERIFIED (2026-12-18). Canonical URL: https://www.aimlquickpath.com/lessons/app-mcp.

**Competitive advantages**
- Follows the newest MCP revision (2026-07-28: no handshake, version in every request) and explains the older handshake for compatibility.
- Teaches the two kinds of error (tool error with isError against JSON-RPC protocol error), which beginner guides often skip.
- Python and C# programs that print exactly the same messages, checked automatically.
- Interactive simulation with five scenarios, four of them failure paths; free, no account, nothing to install to read it.

**Primary and long-tail keywords (demand not measured)**
- Primary: MCP explained; Model Context Protocol tutorial.
- Long tail: what is an MCP server; MCP host vs client vs server; MCP tool error vs protocol error; MCP server/discover; MCP 2026-07-28 changes; MCP vs function calling; MCP vs A2A; MCP C# example; MCP Python example.
- Search-demand evidence: none available (no Keyword Planner account; Google Trends refused automated requests). Do not quote volumes.

**Visual and interactive features to show**
- Diagrams: MCP roles (layers), what a server offers (fan), one tool call (flow), MCP vs function calling vs REST vs A2A (compare); one drawing of host, clients and servers.
- Animated story with three scenarios (order found, someone else's order, unknown tool).
- Simulation "One MCP exchange": works, version retry (-32022), unknown tool (-32602), tool refusal (isError), service timeout.

**Code and its verification status (real runs on 2026-12-17)**
- Python `examples/mcp-basics/mcp_messages.py` (standard library): executed.
- C# twin `examples/mcp-basics/dotnet/Program.cs`: compiled, run, output identical to Python.
- C# SDK server sample (ModelContextProtocol 2.4.1): compiled and run.
- Python SDK server sample (mcp 2.3.0): syntax-checked only on this date; since DEV-AI-01.3 (also 2026-12-17) it is run with the official SDK client in a pinned virtual environment and answers one valid and one refused call.
- C# SDK server sample: since DEV-AI-REL-01A the build also drives it with the official MCP SDK client (one valid and one refused call) instead of only starting it; see qa/code-status.json for the result.

**CPU, GPU, RAM and VRAM learning points**
- MCP itself is messages between programs: the examples ran on a laptop CPU (Windows 11) with no GPU.
- A real assistant also runs a model; its memory needs (RAM, or VRAM on a GPU) come from the model, not from MCP. The lesson's hardware panel links to the GPU memory calculator.

**Organic growth recommendations**
- Lead with the error-handling angle ("two kinds of error, two fixes"): practical and shareable for developers.
- Post the simulation as a short screen recording; invite people to predict the answer to the delete_order question before revealing it.
- Pair with the C# tutorial (DEV-AI-01.2) as a two-part series once both are live.

**Claude's additional organic marketing suggestions**
- A "MCP message cheat card" image built from the lesson's flow diagram.
- A poll: "Who should decide who the user is: the model or the server?" linking to the security section.

**Release candidate (DEV-AI-REL-01A, 2026-12-17):** this page is part of the MCP Foundations release candidate. Its status is PENDING_RELEASE since 2026-12-17 (DEV-AI-REL-01B, draft pull request; LOCAL_ONLY before): approved for the next release, not publicly available; do not link to it until the release row in docs/MARKETING_RELEASES.md says LIVE_VERIFIED. The joint campaign for the three MCP pages is in that file under "MCP Foundations campaign".

**Intended release date (DEV-AI-REL-01C, 2026-12-18):** the owner chose 18 December 2026. The publication date 2026-12-18 is set in `src/data/page-dates.mjs` on the release branch (pull request 29); the content date stays 2026-12-17. Verified locally on 2026-12-18: the release-date gate (`RELEASE=1 npm run test:dates`) and the Cloudflare-equivalent build (`WORKERS_CI=1`, `SITE_URL` set) pass; the lesson shows "content last changed 17 December 2026", matching its structured data (lessons carry no publication date by design); its canonical address and sitemap entry are correct; static checks, link audit, 228 of 228 Edge browser checks, the layout test (1159 page loads, 0 problems) and the package checks (59) pass. Status stays PENDING_RELEASE (not publicly available) until the live address is checked after the production deployment. If the deployment happens on a later day, the publication date is changed first.

**Production release (DEV-AI-REL-01D, 2026-12-18): LIVE_VERIFIED.** Released on 2026-12-18 with pull request 29 (merge commit 48f09b6), Cloudflare build 05e31b30-b4ad-4c72-b1e2-83fc945f3e0a, Worker version 3f302cde-97cf-45a9-ac7c-83be16ade5b9 (100% of traffic). Checked on the live site the same day: https://www.aimlquickpath.com/lessons/app-mcp answers HTTP 200 with a self-referencing canonical tag, one H1, no noindex, "Content last changed 17 December 2026" matching `dateModified` and the sitemap `lastmod`, a sitemap entry and an llms.txt entry; it renders without errors in Microsoft Edge in light and dark themes at 1440 and 390 px. Posts may now link to it.

## Ready for marketing (DEV-AI-REL-01F, 2026-12-18)

**Campaign status: READY FOR MARKETING.** Page status LIVE_VERIFIED since 2026-12-18. Verified address: https://www.aimlquickpath.com/lessons/app-mcp. Release: pull request 29, merge commit 48f09b6, Cloudflare build 05e31b30-b4ad-4c72-b1e2-83fc945f3e0a, Worker version 3f302cde-97cf-45a9-ac7c-83be16ade5b9, deployment a8bfb8bc-eaad-41d9-a298-b5604c71c541. The keywords, hooks, carousel with alt text, reel ideas and Claude's additional organic marketing suggestions above remain valid.

**Hardware learning points (from the page's hardware panel)**
- The page's panel "Can I run this on my laptop?" says: CPU only, yes (Python 3.10+ standard library or the .NET 10 SDK; measured on Windows 11). No model, no paid API, no NVIDIA GPU and no Apple GPU are needed, because MCP is messages between programs, not model maths.
- Tested on Windows 11, Intel Core i5-1135G7, 31.7 GB RAM, Intel Iris Xe graphics, no NVIDIA GPU (2026-12-17).
- Hook: "You can learn MCP on an ordinary laptop: no GPU needed." (tested on one Windows 11 laptop; do not promise every machine) A real assistant also runs a model, whose RAM or VRAM needs come from the model; link the GPU memory calculator for that question.

**Known limitations (say nothing that contradicts them)**
- Streamable HTTP is explained but was not run; only stdio was run.
- Lessons show the date the content last changed (17 December 2026), not a publication date.
- No manual screen-reader session has been run; automated accessibility-tree checks passed in light and dark themes.
- Browsers: Microsoft Edge and Google Chrome are tested automatically; Firefox is checked by screenshots only and Safari is untested.
- Search demand for the keywords was not measured; do not quote volumes, reach or rankings.
- The order data in every example, simulation and image is made up; say so in captions and alt text.

**Posting rules:** link only to the verified address above; post images only after owner approval; no paid promotion (none is approved); no AdSense or advertising claims; every number in a post must come from the page or its tested run.

## Corrections and social status (DEV-AI-01.4, 2026-12-18)

- **Social status:** PARTIALLY_PUBLISHED. Post 06 (Facebook and Instagram, owner-confirmed, date not recorded) introduced MCP, how it works, the Python and C# examples and the hardware needs; do not repeat that introduction. Published posts are recorded only in `docs/marketing/SOCIAL_POST_LOG.md`, and only when the owner confirms them.
- **Next distinct angle for this page:** "Two kinds of error, two fixes" (a tool error the model can read against a protocol error for your code), as a carousel and then the simulation Reel. The other shared hooks belong to other posts; see "Revised sequence after Post 06" in `docs/MARKETING_RELEASES.md`.
- **Hardware wording:** Corrected in DEV-AI-01.4 (2026-12-18, PENDING_RELEASE since 2026-12-18 in DEV-AI-REL-02A/02B, not yet live): tested on Windows 11 only; macOS and Linux are expected to work but were not tested. The live page still shows the older panel until then; posts must use this corrected wording.
- **Removed:** the phrases "any laptop" and "any CPU", which the test evidence does not support, and the instructions written before the release (placeholder links and "use until release" addresses). The dated release paragraphs above are kept as history.
