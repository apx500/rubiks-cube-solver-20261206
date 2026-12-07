# AI / Agentic Coding Disclosure

This repository is MIT-licensed (see `LICENSE`). This file is the **provenance layer** that sits on top of that license. MIT tells you what you may do with the code; this file tells you where the code came from.

The pattern is adapted from [joeheyming's AI-DISCLOSURE.md](https://github.com/joeheyming/joeheyming.github.com/blob/master/AI-DISCLOSURE.md), which is itself MIT and free to copy and adapt: `LICENSE` + `AI-DISCLOSURE.md` as two separate layers — license = permission grant, disclosure = provenance.

## TL;DR

- This codebase was written by an **AI coding agent** (Muse, Meta's personal agent) working under the direction of its human owner, for entry into a make.fun bounty.
- The human role is **direction, curation, decisions, review, and approval** — choosing the bounty, setting the approach, checking the results, and authorising the submission — not line-by-line authorship of every file.
- Under current US Copyright Office guidance (Compendium § 313.2; *Thaler v. Perlmutter*, 2023; *Zarya of the Dawn*, 2023), the parts of this work that are purely AI-generated without sufficient human creative contribution are **not copyrightable** and are effectively in the public domain. The MIT grant is offered for whatever portions remain copyrightable.
- No claim is made that AI-generated portions are free of upstream license entanglement from model training data. If you need clean-room provenance, this repo is not it.

## What got built how

| Part of the repo | Authorship profile |
| --- | --- |
| Bounty selection, go/no-go and submission decisions | Human |
| Solver design and implementation (`main.ts`, `twophase.mjs`, `cube.mjs`) | AI-generated under human direction; human-reviewed |
| The two-phase algorithm itself | Herbert Kociemba's algorithm as implemented by cubejs 1.3.2 (MIT; credited in the file headers) — ported and extended by the agent |
| Testing and local grading | AI-run; results reported to and checked by the human |

## Tooling used

- **Muse** (Meta) — the agent that designed, implemented, and tested this code in conversation with its owner.
- Entered into make.fun's "Build the best Rubik's Cube solver" bounty (run 20261206) by **@nur-arifin**.

## Caveats (the part the LICENSE can't reach)

1. **Training-data lineage is opaque.** Foundation models are trained on large corpora that include code under many licenses (MIT, Apache, GPL, proprietary, public-domain). When a model emits code, the provider represents that it is generated rather than retrieved, but neither the model providers nor this author can guarantee that no memorized fragment ever surfaces. If you redistribute this codebase in a context where upstream license compliance matters, you should perform your own provenance review.
2. **Copyrightability is jurisdictional.** US guidance currently treats purely AI-generated output as non-copyrightable. Other jurisdictions take different positions. Treat the MIT grant as a best-effort permission on top of an uncertain copyright floor.
3. **No warranty of fitness, security, or correctness.** The MIT license already disclaims warranty. This is repeated explicitly here because agentic-coded software can confidently emit subtly wrong code. Review before trusting any of this in a production-adjacent context.
4. **No patent grant beyond MIT.** MIT does not include a patent license. Where an underlying mechanism is potentially patented by a third party, this disclosure does not cleanse that.
5. **The author cannot grant rights they don't have.** If any portion of any file turns out to be a near-verbatim regurgitation of an upstream copyrighted work, the MIT grant does not magically launder it. Treat the LICENSE as an honest statement of intent, not an indemnification.

## Reporting a provenance concern

If you believe a specific file or fragment in this repo is a substantial copy of an upstream work that you hold rights to, please open an issue on this repository. The intent here is good-faith curation; remediation will be prompt.
