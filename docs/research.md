# Research notes (gathered Dec 7, 2026)

Two research agents gathered this through web reading. Claude wrote this summary. Each item says whether it was read at the source that day. Check a source yourself before you rely on it in the game.

## 1. Prior work to cite or borrow from

**Tabletop exercises**
- AI 2027 tabletop (AI Futures Project). Roles: US government, lab leadership, safety team, China, the public, the AIs. A facilitator adjudicates with dice. https://ai-2027.com/about
- Intelligence Rising. 43 facilitated games. Races destabilize, and agreements form then break. https://arxiv.org/abs/2410.03092

**LLM agents in strategic games**
- Rivera et al. 2024, "Escalation Risks from Language Models in Military and Diplomatic Decision-Making". All five models escalated and showed arms-race dynamics. https://arxiv.org/abs/2401.03408
- Lamparth et al. Compared LLMs with 214 human experts in a US-China game. LLM responses can be more aggressive and depend on wording. https://arxiv.org/abs/2403.03407
- Payne 2026. Frontier models deceived, and no model chose accommodation or withdrawal. https://arxiv.org/abs/2602.14740
- Elbaum and Panter 2025. Two simple prompt changes cut escalation a lot. Behavior depends on the prompt. https://arxiv.org/abs/2508.01056
- Pham et al. 2026. The closest match: a repeated safe-versus-fast AI race with 2 to 5 LLM players. Models track state and payoffs poorly. https://arxiv.org/abs/2608.01193
- Buscemi et al. 2025. LLM developers, regulators and users defect more than game-theory agents. https://arxiv.org/abs/2504.08640
- Snow Globe (IQT). Any role can be a human or an AI. https://arxiv.org/abs/2404.11446

**Moral theories as agents**
- No study was found that puts named philosophers into a race simulation. That is this project's new part.
- ADEPT. Kantian and consequentialist persona panels reached the same policy by different arguments. https://arxiv.org/abs/2505.21112
- MoralSim. No model stays consistently moral under payoff pressure. https://arxiv.org/abs/2505.19212
- Tennant et al. Deontological and utilitarian rewards in the iterated prisoner's dilemma. https://arxiv.org/abs/2410.01639

**Known failure: every philosopher picks the same cautious move.** Fixes used in this build: a fresh call each turn, a forced answer format, a hard decision rule per persona, and trade-offs where caution costs something.

## 2. Real events for the scenario

**Read at the source on Dec 7, 2026**
1. Jun 2, 2026. Executive Order 14409 asks labs to join a voluntary 30-day pre-release review. https://www.congress.gov/crs_external_products/IF/HTML/IF13268.html
2. Jun 12, 2026. A US export-control directive suspends foreign access to two frontier models. https://www.anthropic.com/news/fable-mythos-access
3. Jul 16, 2026. Moonshot releases Kimi K3 with open weights. https://www.theregister.com/ai-and-ml/2026/07/23/senior-white-house-official-claims-chinas-k3-model-stolen-from-anthropic/5276804
4. Jul 17, 2026. Xi Jinping promotes open-source AI. https://capacityglobal.com/news/president-xi-calls-for-ai-cooperation/
5. Jul 2026. The UN scientific panel's preliminary report. Yoshua Bengio: "AI capabilities are outpacing both scientific understanding and governments' ability to adapt". https://news.un.org/en/story/2026/07/1167853
6. Sep 25, 2026. The US and China set up a Super Intelligence Dialogue and an incident channel. https://www.whitehouse.gov/fact-sheets/2026/09/fact-sheet-president-donald-j-trump-advances-a-fair-and-reciprocal-relationship-with-china-while-hosting-historic-state-visit/
7. Nov 5, 2026. METR: one lab is improving "at around twice the rate" of before, and most of that comes from using AI for R&D. https://metr.org/blog/2026-11-05-anthropic-ai-rd-acceleration-assessment/
8. Nov 30, 2026. A lab delays pretraining by six weeks, adopts a 14-day wait before using a new model on its own research, and proposes a legal waiting period of "perhaps 60 to 90 days". https://darioamodei.com/post/we-must-pace-the-frontier-part-2
9. Nov 30, 2026. OpenAI: "We would rather never build superintelligence than build it in a way that surrenders humanity's control over its own future." https://openai.com/index/people-must-remain-in-control-of-the-future/
10. Dec 3, 2026. Nvidia's chief tells the Senate chips are being smuggled. Three export-control bills advance. https://thehill.com/policy/technology/6260692-congress-ai-chip-export-controls/
11. Dec 5, 2026. Two labs' unreleased models find weaknesses in internet cryptography. https://www.anthropic.com/news/joint-statement-cryptography
12. Open models trail closed frontier models by about four months (Epoch, May 29, 2026). https://epoch.ai/data-insights/open-closed-eci-gap

**Arguments against slowing down, read at the source**
- Jensen Huang: "It is beneficial to the United States for the American technology stack to be the foundation by which the world builds its industry". (The Hill link above.)
- David Sacks, quoted secondhand: "The regulatory capture could not be more obvious". https://2paragraphs.com/2026/12/david-sacks-slams-anthropic-ceos-ai-speed-limit-proposal-the-regulatory-capture-could-not-be-more-obvious/
- Andrew Yoon (CivAI), from the other side: "Nothing he proposes would stop AI progress from dramatically accelerating from where it is today." https://techcrunch.com/2026/11/30/anthropic-delays-its-next-ai-model-as-amodei-calls-for-laws-to-slow-the-frontier/

**Seen only in notes or search snippets. Verify before use.**
- METR, Nov 20, 2026: task length doubles every 3.6 months. https://metr.org/blog/2026-11-20-q4-2026-capability-update/
- Six firms signed a voluntary White House accord, Sep 29, 2026.
- OpenAI dismissed three safety researchers, about Oct 2, 2026.
- The White House accused Moonshot of distilling a US model into Kimi K3, Jul 22, 2026.

**Not found**
- Any model that failed a pre-launch safety evaluation.
- A Chinese official or scientist arguing in 2026 to slow down.
- A treaty proposal or an enacted compute cap.

## 3. How the game's rules map to the real world

| Rule in the game | Real-world basis |
|---|---|
| "Let the model build the next model" compounds capability | METR, Nov 5, 2026 |
| Labs behind the leader close part of the gap each turn | Epoch's four-month lag; open weights |
| The agreement starts only if every lab offers it together | The Sep 25 dialogue; no binding treaty exists |
| Breaking the agreement pays a bonus | Intelligence Rising: agreements form, then break |
| Incidents rise when capability outruns safety | The Dec 5 cryptography statement |

The numbers in `src/engine.js` are design choices. They are not estimates of real probabilities.

## Opening news montage (added Dec 8, 2026)

Two items predate the list above. Both are widely reported public documents.
- Mar 22, 2023. Future of Life Institute open letter, "Pause Giant AI Experiments", asks labs to pause training of systems more powerful than GPT-4 for at least six months. https://futureoflife.org/open-letter/pause-giant-ai-experiments/
- May 30, 2023. Center for AI Safety, "Statement on AI Risk": mitigating the risk of extinction from AI should be a global priority. https://www.safe.ai/work/statement-on-ai-risk

The other four headlines come from items 5, 3, 7 and 11 in the list above.

## AI 2040: Plan A, read Dec 8, 2026

Source: https://ai-2040.com/ and https://ai-2040.com/summary (AI Futures Project). I could read the summary, the 2027 and 2028 chapters, and the "Incremental AI Policy Wishlist". Later chapters did not load as text, so crises after 2028 use the chapter headings only.

Used in the game:
- Compute tracking, export control enforcement, verification R&D: the geopolitics branch. The source says new export controls "exacerbate the US/China race", so that ability raises tension.
- Public model specifications and whistleblowers: the society branch.
- Self-destruct switches on datacenters ("mutually assured compute destruction"): the kill switch ability.
- 2027: "datacenters using too much water" is the first crisis. 2028: "AI on the Ballot" is the second.
- Covert AI projects: the crisis that compute tracking answers.
