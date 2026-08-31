# AI News Research — 2026-08-31

> Daily digest compiled from multiple AI-news roundups and trackers. Fast-moving
> stories; figures reflect what sources reported as of 31 Aug 2026 and should be
> spot-checked before any high-stakes use.

## Top stories (ranked)

1. **Sony Music Publishing and Warner Chappell sue Anthropic (Aug 28).** The
   publishers accuse Anthropic of a **"brazen campaign"** of illegally torrenting,
   scraping and downloading **tens of thousands** of copyrighted songs — including
   *Eye of the Tiger* and Taylor Swift's *Paper Rings* — to train Claude. They seek
   up to **$150,000 per song**, and name co-founders Dario Amodei and Ben Mann
   personally. *[POLICY]*
   *Why it matters:* the broadest music-copyright suit yet against an AI lab, right
   after Anthropic's $1.5B book-piracy settlement.

2. **OpenAI to cut Cursor off its models by Nov 12 — over SpaceX/xAI ties (Aug 29).**
   OpenAI notified Cursor-owner SpaceX it will wind down the model-supply contract,
   citing Elon Musk's own admission that **xAI distilled OpenAI's models** in breach
   of terms. SpaceX closed its **$60B** acquisition of Cursor's parent Anysphere in
   August. *[BUSINESS]*
   *Why it matters:* a rival's AI supply chain gets severed over a competitor's ToS
   breach — a preview of how M&A can trigger model lock-out.

3. **DeepSeek nears $7.4B round ahead of a 2027 Shanghai IPO (Aug 28–29).**
   Tencent and CATL are reported evaluating roughly 10B and 5B yuan stakes; pre-money
   valuation is reported between **$59B and $74B** depending on outlet —
   **Unconfirmed** which figure is final. Proceeds are earmarked for model R&D and
   compute. *[BUSINESS]*
   *Why it matters:* China's leading open-weight lab moves toward a public listing
   while still racing frontier labs on compute.

4. **Anthropic warns infostealer malware is hijacking Claude sessions.** Malware
   families (**Vidar, Lumma, StealC, RedLine, Acreed** on Windows; **AMOS** on a
   small number of Macs) stole login sessions and drained usage quotas. Anthropic
   signed out affected accounts, **wiped saved payment methods**, and refunded
   unauthorized charges. *[SAFETY]*
   *Why it matters:* the attack targets the browser session, not Claude itself —
   a reminder that AI accounts are now a malware target class.

5. **Nvidia's Vera Rubin NVL72 ramps to full production for "agentic AI factories."**
   The rack-scale platform pairs Rubin GPUs with a Vera CPU, claiming **30x** more
   throughput per megawatt and **35x** lower token costs than Grace Blackwell —
   aimed squarely at long-context, multi-step agent workloads. *[PRODUCT]*
   *Why it matters:* infra vendors are now designing hardware around agents, not
   just raw model training.

6. **Grok 4.6 ties GPT-5.6 Sol on Artificial Analysis' Intelligence Index.** xAI's
   update (now shipping under the **SpaceXAI** banner post-merger) scores **61**,
   just behind Claude Opus 5 (63) and Claude Fable 5 (62); it tops knowledge-work
   evals like GDPval-AA v2 and the Harvey legal benchmark. Priced ~**$2/$6** per
   million input/output tokens. *[MODEL]*
   *Why it matters:* no single model leads everywhere now — labs are winning on
   different task types, not one leaderboard.

## Benchmark leaderboard (as of late Aug 2026)
- **Coding:** **Claude Opus 5** — SWE-bench Verified **96.0%**
- **Science / reasoning:** **Sakana Fugu-Ultra** — GPQA Diamond **95.5%**
- **Computer use:** **Qwen 3.8 Max** — OSWorld-Verified **86.1%** (Alibaba claim, edges Claude Fable 5's 85.0%)

## Also notable
- **Claude Sonnet 5's $2/$10 intro pricing made permanent** (Aug 10–11) — Anthropic
  cancelled the planned Sept 1 hike to $3/$15.
- **ChatGPT retired its standalone DALL-E GPT** (Aug 30) as OpenAI consolidates
  image generation into the main app.
- McKinsey's "State of AI in 2026" survey: **32%** of organizations skipped buying
  a software product/feature because they could build it in-house with agentic
  coding tools.
- Record funding pace continues: **$510B** in global venture capital in H1 2026,
  with OpenAI + Anthropic alone accounting for **$217B (43%)** of it.
- Andreessen Horowitz closed a **$1.1B** "Machine Age Fund" for AI physical
  infrastructure — chips, data centers, robotics.
- GPT-Live (OpenAI's full-duplex voice model, sub-300ms latency) continues rolling
  out to ChatGPT Voice and toward an API release.

## Sources
- techcrunch.com/2026/08/29 (Sony/Warner vs. Anthropic)
- axios.com/2026/08/29 · variety.com/2026/music/news · musicbusinessworldwide.com
- engadget.com/2246969 (OpenAI–Cursor) · cnbc.com/2026/06/16 (SpaceX–Cursor deal)
- techjacksolutions.com (Nov 12 cutoff date)
- chinamoneynetwork.com/2026/08/29 · techstartups.com/2026/08/28 (DeepSeek round)
- securityweek.com · bleepingcomputer.com (Anthropic infostealer warning)
- nvidianews.nvidia.com · blogs.nvidia.com (Vera Rubin NVL72)
- benchlm.ai/models/grok-4-6 · officechai.com (Grok 4.6 benchmarks)
- llm-stats.com/benchmarks/swe-bench-verified · benchlm.ai/benchmarks/gpqa
- enterprisedna.co (Sonnet 5 pricing) · news.crunchbase.com (H1 2026 VC totals)
