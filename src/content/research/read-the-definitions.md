---
title: 'Read the Definitions: Where Open Models Show Up in Current AI Legislation'
dek: Whether a bill reaches open-weight developers often comes down to one definition. Here is how several bills and executive actions handle it, quoted from the official texts.
kind: Legislative Analysis
author: OSAI Defense Policy Team
published: 2026-12-11
topics:
  - open-weights
  - frontier-safety
  - preemption
  - licensing
citations:
  - label: S. 2938, Artificial Intelligence Risk Evaluation Act of 2025, text as introduced (GovInfo)
    url: https://www.govinfo.gov/content/pkg/BILLS-119s2938is/html/BILLS-119s2938is.htm
  - label: H.R. 9925, FRONTIER Act, text as introduced (GovInfo)
    url: https://www.govinfo.gov/content/pkg/BILLS-119hr9925ih/html/BILLS-119hr9925ih.htm
  - label: H.R. 10152, Open-Source AI Leadership Act, text as introduced (GovInfo)
    url: https://www.govinfo.gov/content/pkg/BILLS-119hr10152ih/html/BILLS-119hr10152ih.htm
  - label: H.R. 5388, text as introduced (GovInfo)
    url: https://www.govinfo.gov/content/pkg/BILLS-119hr5388ih/html/BILLS-119hr5388ih.htm
  - label: Executive Order 14409, Promoting Advanced Artificial Intelligence Innovation and Security (Federal Register)
    url: https://www.federalregister.gov/documents/2026/06/05/2026-11415/promoting-advanced-artificial-intelligence-innovation-and-security
  - label: New York S8828 (2025–2026), RAISE Act chapter amendment (NY Senate)
    url: https://www.nysenate.gov/legislation/bills/2025/S8828
  - label: Texas HB 149 (89R), enrolled text (Texas Legislature Online)
    url: https://capitol.texas.gov/tlodocs/89R/billtext/html/HB00149F.htm
  - label: Illinois SB 315, enrolled text (Illinois General Assembly)
    url: https://www.ilga.gov/Legislation/BillStatus?DocNum=315&GAID=18&DocTypeID=SB&SessionID=114
review:
  status: draft
---

Bill titles tell you what a law is *about*. Definitions tell you whom it *reaches*. For open-weight AI, the key definitions are usually "deploy," "release," "developer" and "frontier model." Below we quote how several current measures define those terms. Every quotation links to the official text. Statuses are current as of the date above. Check the [policy tracker](/policy-tracker/) for updates.

None of the federal bills below is law. Each is labeled on the tracker as **Proposed** until enacted.

## Where release counts as deployment

**S. 2938, Artificial Intelligence Risk Evaluation Act of 2025** (in committee). <span class="claim claim--fact">From the text</span> The bill defines "deploy" to include providing access to an advanced AI system "outside the custody of the developer, including by releasing an open-source advanced artificial intelligence system." Advanced systems are those trained with more than 10²⁶ operations. The bill bars deploying such a system unless the developer complies with the evaluation program, under penalties of at least $1,000,000 per day.

<span class="claim claim--argument">Our argument</span> This is the clearest example of a bill that treats publishing a model as equivalent to selling one. Whatever one thinks of the evaluation program itself, open release above the threshold would be legally conditioned on federal participation.

**H.R. 9925, FRONTIER Act** (in committee). <span class="claim claim--fact">From the text</span> A "substantial modification" of a frontier model is defined to include "releasing a model weight of" the model, which triggers a new catastrophic-risk assessment. The bill also contains a section preempting certain state requirements, including requirements tied to the release of AI models.

## Where coverage turns on size, not release

**New York's amended RAISE Act (S8828, Chapter 96 of 2026)**, **California SB 53 (Chapter 138 of 2025)** and **Illinois SB 315 (Public Act 104-0538)** are all enacted. <span class="claim claim--fact">From the texts and official summaries</span> Each sets core obligations by training compute (more than 10²⁶ operations) and, for the heaviest duties, by developer revenue (over $500 million). The New York and Illinois texts, as reviewed, do not mention open-source or open-weight models. New York's framework duty includes cybersecurity for "unreleased model weights."

<span class="claim claim--argument">Our argument</span> High compute and revenue thresholds keep these laws away from almost all independent developers, startups and researchers. That is the right instinct. The remaining question for open-weight developers is how the duties apply once weights are public, which is something the statutes largely leave to implementation.

## Where the definition is broad by default

**Texas HB 149, the Texas Responsible Artificial Intelligence Governance Act** (enacted; effective January 1, 2026). <span class="claim claim--fact">From the text</span> "Developer" covers a person who develops an AI system that is "offered, sold, leased, given, or otherwise provided in this state." The prohibited-conduct provisions are aimed at intent, such as systems intended to incite harm, rather than at model release.

## Where openness is protected expressly

**H.R. 10152, Open-Source AI Leadership Act** (ordered reported by the House committee 26–21 on September 16, 2026). <span class="claim claim--fact">From the text</span> The bill defines an "open artificial intelligence model" by publicly released weights or open licensing, directs Commerce to support adoption of "qualified open models" from U.S. persons, and states: "Nothing in this Act may be construed to authorize the Secretary to ban, restrict, or otherwise make unavailable an open artificial intelligence model in interstate or foreign commerce."

**Executive Order 14409** (signed June 2, 2026). <span class="claim claim--fact">From the text</span> Section 3(c) states that nothing in that section authorizes "a mandatory governmental licensing, preclearance, or permitting requirement for the development, publication, release, or distribution of new AI models, including frontier models." Its pre-release access framework for covered frontier models is voluntary.

## Preemption cuts both ways

**H.R. 5388** (in committee) would bar states, for five years, from enforcing laws that "limit, restrict or otherwise regulate" AI models and systems in interstate commerce, with listed exceptions. <span class="claim claim--argument">Our argument</span> A federal standard can spare small developers a fifty-state patchwork. But preemption is only as good as the federal rule that replaces state law. A preemptive federal regime that treats publishing weights as deployment would be worse for open development than the state laws it displaces.

## What we're watching for

<span class="claim claim--position">OSAI Defense position</span> In every bill, we read four things first:

1. **How "deploy," "release" and "make available" are defined**, and whether publishing weights is included.
2. **Thresholds**: compute, revenue and spending tests that decide who is covered.
3. **Express protections** for open-source software and open-weight publication, and whether they use a definition real-world open models can meet.
4. **Where duties fall**: on the party that controls how a system is used, or on everyone upstream.

*This analysis summarizes official texts as introduced or enacted; amended versions may differ. Spot an error? [Request a correction](/contact/).*
