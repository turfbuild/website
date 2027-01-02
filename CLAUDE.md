# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## What this is

The product marketing site for **Turf** (turf.build) — a new engine for infrastructure as code:
Terraform-compatible, built on OpenTofu, driven by AI agents over MCP, governed by the plan. Astro
static site, deployed to
GitHub Pages at the apex domain via `.github/workflows/deploy.yml` on every push to `main`. There
is no CMS, no backend, no test suite.

## Commands

```bash
npm install
npm run dev      # http://localhost:4321
npm run build    # → dist/
npm run preview  # serve the built output
npm run check    # astro check — types + template diagnostics; the only "test" here
```

Node 22+ (CI pins 22). `npm run check` is the pre-commit gate — run it after editing any `.astro`
frontmatter or inline `<script>`, since those are typechecked under `astro/tsconfigs/strict`.

## Architecture

**One global stylesheet, not scoped styles.** `src/styles/global.css` (~730 lines) *is* the design
system: `:root` custom-property tokens plus every component class (`.band`, `.beat`, `.step`,
`.feature`, `.codeblock.rounds`, `.stackbuild`, `.agentloop`, `.eco-grid`, `.fig` and the `.f-*`/`.s-*`
figure utilities, `.toolgrid`, `.tier`, `.matrix`, `.codeblock`, `.term`, …). It is imported exactly
once, by `src/layouts/Layout.astro`. New UI should reuse existing classes and tokens rather than
introduce ad-hoc CSS. Astro `<style>` blocks are the exception, used only for genuinely page-local
visuals (`pages/demo.astro`'s link rows, `pages/contact.astro`, `pages/engine.astro`'s two-layer
frame) — and note a scoped rule may need extra specificity to beat a global one (the global
`.codeblock.rounds .round pre` outranks `.codeblock pre` the same way). Grid children that hold a
`<pre>` need `min-width: 0` (the new grids set it) or the column grows to the longest line.

**Theming is three-way.** Every color token is declared in `:root` (light), in
`@media (prefers-color-scheme: dark)`, *and* in `:root[data-theme="light"]` / `:root[data-theme="dark"]`.
Any new token must be added to all of those blocks, or it will break in one mode. Never hardcode a
hex value in markup — use `var(--ink)`, `var(--ok)`, `var(--muted)`, etc. The six stack-layer
tokens (`--stack-host` … `--stack-workload`, each with an `-ink` partner for text on it) and
`--fig-stroke` were added 2026-10-20 for the hero's stack and the ported figures; their light values
are the paper's, the dark ones keep the ramp legible.

**Layout owns all `<head>` concerns.** `Layout.astro` derives the canonical URL and OG image from
`Astro.site`, renders OG/Twitter meta (including the image's declared type/dimensions/alt, so
scrapers that never fetch `og.png` still render a full card), preloads the self-hosted woff2, and
gates the Google Analytics tag behind `import.meta.env.PROD` (so dev never sends hits). `TopNav` and
`Footer` are rendered by the layout, so pages render body content only. The one exception is the
`banner` slot, rendered above `TopNav`: only home fills it, with `components/Announcement.astro`: the
*Metal to Tokens* strip until the 1.0 release (10/16; from 10/18 it linked `/reference-architectures/`),
the Turf 1.0 strip linking `/engine/` from the release on (launch plan §8), and since 2026-11-07 the
current release's strip (Turf 1.5: the Community Edition) linking its notes at
`/docs/releases/1-5/`; move it with each release.

Pages pass four props, all optional: `title`, `description`, `noindex`, `jsonLd`.
- **`noindex`** emits `robots: noindex,follow` *and* suppresses `canonical`/`og:url` — only `404.astro`
  uses it. A self-canonical pointing at a route that doesn't exist is worse than no canonical.
- **`jsonLd`** takes a schema.org node or array of them and renders each through
  `components/JsonLd.astro` (`set:html` + `is:inline`, which keeps Astro from parsing the JSON's
  braces as JSX). **Never hand-write an `application/ld+json` script tag into a page.** Home carries
  `Organization` + `WebSite` + `SoftwareApplication` cross-referenced by `@id`; the pages under `/reference-architectures/` carry a
  `BreadcrumbList`, each paper's page is a `TechArticle` whose `associatedMedia` is the PDF, and the
  index of papers is a `CollectionPage`.
  The `SoftwareApplication` node **deliberately omits `offers`** — a `price: 0` would assert the
  product is free for everyone, when government, larger organizations and use beyond the Community
  limits are licensed (`/pricing/`, `/licensing/`); its `license` points at the terms themselves,
  `/license/v1/`, instead. Don't add an offer.
- **Titles stay Turf-leading (`Turf — …`)** — reaffirmed 2026-08-25 — but must earn the full SERP
  budget: aim 50-60 characters and put query terms after the dash (`Turf — Get started: install the
  CLI and MCP server`, not `Turf — Get started`). **Descriptions run 140-158 characters, plain text**
  — no backticks or markdown; they render literally in a result snippet.

**Pages compose components; the home page composes them all.** `pages/index.astro` is nothing but an
ordered list of section components (redesigned 2026-10-20, revised 10-21 and 11-07): FigureDefs, Hero (with
StackBuild), WhyEngine (two figures: the engine map and a run timeline; it carries the legacy
`#product` anchor), DriftDetection (since 2026-11-15, `#drift`: "On watch, between plans.", the
headline of 2026-11-16, over a lede that opens "Turf brings continuous drift detection to everything a
Terraform provider manages." and says it is not a scheduled plan; the
signal → read → notice → agent → plan figure, four supports as a ticklist and one illustrative
exchange; it sits right after WhyEngine because watching between plans is the first thing only an
engine that does not exit can do), ActionsInPlan,
AgentInLoop, CompatibilityTeaser (three ecosystem cards), OpsEnvironment (the ops-environment band,
moved from `/use-cases/` on 2026-10-21: the lane figure, the backend/registry/ephemeral HCL, a
ticklist, proof links), Engine (since 2026-11-07 the best-of-both grid, headed "Infrastructure as
code, reimagined for AI." since 2026-11-16: eight tiles with a provenance chip row each, Terraform · OpenTofu · Turf; continuous drift
detection is a double-wide tile whose right half is three notices drawn as a terminal, the slot a
console still of the Drift tab takes once one exists from a real run, and the console with its still
is the full last row (`.sol.wide.full`), so the grid has no orphan cell; it replaced the fan-out
figure and the encryption HCL, and `figures/FanOutFigure.astro` is kept but rendered nowhere), UseCasesTeaser, ExamplesTeaser (the
three marquee examples of `src/data/examples.ts`, the kagent figure, the home page's marks note),
Papers (the three covers, the Scarf links tagged `?src=home-papers`), Partner. The Flexibility band
(interfaces and models) was folded into the hero chips and the grid on 2026-11-07. Those components
carry the home-page anchor ids (`#product` on WhyEngine, `#compatibility` on CompatibilityTeaser,
`#ops-environment` on OpsEnvironment, `#features` on Engine, `#use-cases` on UseCasesTeaser,
`#examples` on ExamplesTeaser, `#papers` on Papers, `#get-started` on Footer);
cross-page links use a leading slash (`/#product`) so they work from subpages. UseCasesTeaser also
carries an empty legacy anchor span `#solutions` (the 2026-08 UseCases section replaced Solutions,
then SolutionsTeaser replaced UseCases, then the name went back to use cases on 2026-10-21) so old
inbound links still land — don't remove it. A
standalone `/how-it-works` page was tried and dropped (too thin), and the HowItWorks band ("Layered
stacks converge in rounds", the two-round HCL and the five-step strip) was removed on 2026-11-07
(Eron: little value there): the loop now lives in WhyEngine's run timeline, the grid's "Stacks, in
rounds" tile and `/docs/concepts/rounds/`. The home
band striping alternates `band`/`band alt` in the order above (WhyEngine is plain, right under the
hero; DriftDetection is the first `alt`; `Partner` takes `alt={false}` on home and stays `alt` on
`/use-cases/`) —
inserting or removing a section means re-checking the alternation. Subpages follow a fixed shape:
`.subhero` → alternating `.section` / `.section alt` → `.prose` or a grid. `pages/use-cases.astro`
is the five-use-case page (one section per job, each: who it's for, a figure, HCL, Day 1 / Day 2
beats, proof links, a CTA; ids `gpu-clouds`, `kubernetes-fleets`, `installers`, `agents`, `ci-cd`); the home
teaser cards (`.solutions`, three columns, 3 + 2) link `/use-cases/#<id>`. `ci-cd` (2026-10-31) is
Terraform delivery on GitHub Agentic Workflows with an agent in the pipeline; its figure is Figure 1 of
*Pull Request to Production* and its panel is the agent's real review on PR #5 of
`turfbuild/turf-agentic-workflows`. "Your ops environment" was its
§04 until 2026-10-21, when it moved to the home band (a property of the engine, not a job). Since 2026-10-21 `installers` carries no HCL
block: its figure is the convergence loop between the product (north, an internal web app) and the
customer's cloud account (south), and the installer's steps live in the linked example. In `agents`,
tool and skill names carry no underscores ("skill: authoring HCL", "provider search · describe",
"awaiting plan", "awaiting approval"); HCL resource types keep theirs. It was `/solutions/` for one unpublished
day (2026-10-20); nothing ever linked it. Every section's HCL is
quoted from `turfbuild/turf-examples` where a file exists, and captioned "after …" or "illustrative"
where it is adapted; keep that honesty when editing. Since 2026-11-07 `pages/demo.astro` is the **demos hub** behind the nav's "Demos": the three
marquee examples (the AI Cluster Runtime stack on kind, the agent in the cluster with kagent, the
gh-aw pipeline), each as a `.feature` row with its visual (the certify console still, KagentFigure,
PipelineFigure) and the copy of `src/data/examples.ts`, which the home band `ExamplesTeaser` shares
so each example is described once; then the kind-CRD example as round-annotated HCL (`#rounds`), and
the page's own marks note. The console shipped in 1.4: its stills
(`public/console/`, re-taken on 1.4) carry no pill; they render through `components/Still.astro`,
which enlarges the still on click with the HTML popover API (top layer, light dismiss, no script;
pre-2024 browsers get an inert button). A still may repeat across pages, with a distinct `id` per
page; an SVG figure renders once per page. Figures that show an unshipped capability (per-provider
flow control, the valves in FanOutFigure; its three engine replicas shipped in 1.2) tag it
`COMING SOON` inside the SVG and say what is shipped and what is coming in the `.figcap` beside it.

**Client JS is deliberately near-zero.** The only script is the cookie consent. The hero's stack
build-out (`components/StackBuild.astro`) is CSS keyframes in global.css: one 12 s clock, every
element on its own keyframes over the same period (per-element `animation-delay` with `infinite`
never resets together), and each layer carries the *whole* `animation` shorthand — a nameless
`animation: 12s …` base rule is minified to `animation: none`. The HCL line inside a layer is not
animated on its own: a compositor-animated opacity on text inside an animated layer rasterizes blank
in Chrome, so it appears with its layer. The markup is the assembled state, so
it reads correctly with CSS off and under `prefers-reduced-motion` (which sets `animation: none`).
The box is a 16:10 slot a `<video class="stackbuild">` will take when the kinetic-typography video
exists. Keep new interactivity in this style rather than adding a framework integration.

**Figures are inline SVG ported from the reference architecture.** `components/figures/*.astro`
carry Figure 1 (StackFigure), Figure 8 (ShellVsTurfFigure) and Figure 9 (FleetFigure) of
`headquarters/marketing/launch/refarch-neocloud.html`, plus five drawn in the same grammar
(FanOutFigure, InstallerFigure, OpsEnvFigure, and WhyEngine's EngineMapFigure and
RunTimelineFigure, whose lanes follow the console's grammar), PipelineFigure (Figure 1 of *Pull
Request to Production*) and KagentFigure (Figure 1 of *Agentic IaC for Platform Teams*,
`headquarters/marketing/launch/refarch-kagent.html`: what runs where, with the loop as five numbered
steps; its text sizes are the paper's, set inline, and the two labels that named the paper's pages
are reworded), and two for continuous drift detection: DriftFigure
(home; drawn twice, left to right and, below 560px, top to bottom, switched by `.fig.when-wide` /
`.fig.when-narrow`, which is safe because it defines no ids) and DriftEngineFigure (`/engine/#drift`:
the sweep, the confirming read and the read budget, drawn solid because they are built, where the
architecture figure's flow-control valve stays dashed; the in-cluster watcher is not shipped, so since
2026-11-26 its box and its signals arrow are dashed and tagged `COMING SOON`, and the `.figcap` says
the sweep is shipped and the watcher is coming; the home DriftFigure draws the sweep as its one
signal source and no watcher). Geometry is the paper's; every `fill`/`stroke` is a
class from the `.f-*`/`.s-*` utilities and every text a `.t-*` class, so the figures re-theme (never
`fill="#…"` or `fill="var(--…)"` attributes). Marker defs live in `components/FigureDefs.astro`,
rendered once per page at the top of the layout slot (`position:absolute`, not `display:none`:
Safari drops markers from a hidden tree); ids are page-global, so never render a figure twice on a
page. Figure 9's racks, a load-time script in the paper, are generated in the component's
frontmatter. Console stills come from `headquarters/marketing/launch/assets/console/` resized with
`sips -Z 1600 <src> --out public/console/<name>.png` (1600×1000 PNG; JPEG smears UI text).

**The docs at `/docs/` are a second Astro project**, `docs/` (Starlight; added 2026-11-07, plan in
`headquarters/marketing/docs-plan.md`). It has its own `package.json`, `astro.config.mjs` (`base: '/docs'`)
and stylesheet (`docs/src/styles/docs.css` maps the tokens above onto Starlight's `--sl-color-*`). The
root `npm run build` builds the site, then the docs, then `scripts/merge-docs.mjs` copies `docs/dist`
into `dist/docs`; the root `postinstall` installs `docs/`, and `npm run check` checks both. The root
`tsconfig.json` excludes `docs/`. The docs carry their own sitemap (`/docs/sitemap-index.xml`, listed in
`public/robots.txt`), so `/docs/` has no entry in `WEIGHTS` and no page in `src/pages/`. The docs
accept Starlight's client JS (search, theme, sidebar): the near-zero-JS rule below is the marketing
site's. Authoring conventions, components and voice for the docs: `docs/README.md`. Add a sidebar group
in `docs/astro.config.mjs`; every group autogenerates from its directory.

## Copy and voice rules

This is marketing copy for commercial software with a legally-sensitive competitor relationship.
The following were decided deliberately during authoring; re-deriving them from the rendered site is
not possible, and "improving" the wording usually breaks one of them.

**Trademark.** Turf™ is Turf LLC's mark, unregistered: the filing is in flight, and `™` stays
until registration issues. Terraform® is HashiCorp's: that is still how the site refers to it, and
the statement's attribution follows the form HashiCorp's trademark policy prescribes ("… are
trademarks of HashiCorp"), not "a registered trademark of HashiCorp, Inc.", because the
registration's owner of record at the USPTO is now International Business Machines Corporation
(Reg. No. 5954007; HashiCorp, Inc. is the original registrant) (2026-11-16). Ansible® is a mark of Red Hat, LLC,
whose guidelines (<https://www.redhat.com/en/about/trademark-guidelines-and-policies>) are the
source for its attribution line; the Ansible docs style guide
(<https://docs.ansible.com/projects/ansible/latest/dev_guide/style_guide/trademarks.html>), which asks
for the symbol on the first reference, still says "Red Hat, Inc." and is out of date. Helm® and
Kubernetes® are registered marks of the Linux Foundation
(<https://www.linuxfoundation.org/legal/trademarks>, "immediately
after the first usage"); Prometheus® joined that clause on 2026-11-16, as in the PDF: `/engine/` and
`/compatibility/` say "metrics in Prometheus® format". OpenTelemetry® (registered) and Jaeger™ (a
mark in use) are on the same Linux Foundation list and carry their symbols since 2026-11-16.
OpenTofu® is a registered mark of LF Projects,
LLC (USPTO Reg. No. 7852825, registered 2025-07-01; listed at
<https://lfprojects.org/policies/trademark-policy/>), and is not on the Linux Foundation's own list:
corrected 2026-11-16, before which the site marked it as an unregistered mark of the Linux Foundation.
Model Context Protocol® is a registered mark on the same LF Projects list and carries its symbol
where it is spelled out (2026-11-16); the abbreviation "MCP" stays unmarked everywhere (the list
shows "MCP™" as a mark in use: a question left for counsel).
Rules: the symbol appears **once per page, at the first prominent body use** (the hero lede on
home, "Turf™ plans, applies, …"; a subpage's lede) — headlines, `<title>`s, eyebrows, buttons,
code, and figures with their labels and captions stay clean (the engine architecture figure's print
version carries symbols; the web one has none); a mark is never possessive or plural ("Ansible
playbooks", not "Ansible's"), nor hyphenated into a compound ("only in OpenTofu", not
"OpenTofu-only"; "Terraform-compatible" stays); the `turf.build` wordmark itself is unmarked, as in
the PDF. **There are no exceptions**: "Terraform" is only ever used nominatively (compatibility,
comparison), in a headline as anywhere else. History: the home feature grid was headed "A new
Terraform, reimagined for AI." from 2026-11-07 (live), and the drift band was drafted as "Terraform,
on watch." on 2026-11-16 (never published); both were Eron's lines, and both were retired on
2026-11-16, on his decision to err on the side of caution, pending counsel's read. They may return
only if counsel clears them: do not restore either on your own. The current headlines are
"Infrastructure as code, reimagined for AI." (the grid) and "On watch, between plans." (the drift
band; "on watch" as in keeping watch, and `watch` is also the tool's name). Three standing rules
for those two bands (2026-11-16): Turf is the subject of each band's lede
("Turf runs the best of Terraform and OpenTofu on one distributed engine …"; "Turf brings continuous
drift detection to everything a Terraform provider manages."); each band head carries the
non-affiliation sentence as fine print (`.band-head .fine`: under the chip legend in the grid, under
the lede in the drift band), word for word as `CompatibilityTeaser.astro` has it, "Turf is an
independent product built on the OpenTofu framework, not affiliated with or endorsed by HashiCorp.";
and the Terraform chip's swatch (`.chip.tf .sw`) is the site's own ink, never HashiCorp's brand
purple. The footer fineprint carries the
attribution and non-affiliation statement on every page, and `public/llms.txt` and the docs footer
(`docs/src/components/Footer.astro`) the same block, byte for byte (as of 2026-11-16): "Turf™ is a
trademark of Turf LLC. Terraform® is a trademark of HashiCorp. Ansible® is a trademark of Red Hat,
LLC, registered in the United States and other countries. Helm®, Kubernetes®, Prometheus® and
OpenTelemetry® are registered trademarks, and Jaeger™ is a trademark, of the Linux Foundation.
OpenTofu® and Model Context Protocol® are registered trademarks of LF Projects, LLC. All other
trademarks are the property of their respective owners. Turf is not affiliated with, endorsed by, or
sponsored by HashiCorp, IBM, Red Hat, the Linux Foundation, LF Projects or the OpenTofu project."
The catch-all sentence ("All other trademarks …") is part of the statement. The PDFs in
`public/papers/` and their text-of-record Marks sections carry the statement's wording since
2026-11-27 (*Metal to Tokens* v1.2, *Pull Request to Production* v0.5, *Agentic IaC for Platform
Teams* v0.10): "Terraform® is a trademark of HashiCorp", OpenTofu® a registered trademark of LF
Projects, LLC, with LF Projects in the non-affiliation sentence, and Ansible® a trademark of Red
Hat, LLC.
"Terraform" is only ever used nominatively (compatibility, comparison),
never in a product name, domain, or logo. Never write "the Terraform Registry" — its ToS restricts
non-Terraform use; say "module registry", "modules", or "OpenTofu registry". (Decided 2026-10-03
while the neocloud PDF was marked — source of truth: the Marks section of
`headquarters/marketing/launch/refarch-neocloud.md` — and applied site-wide 2026-10-18.)

**Technical accuracy that copy keeps getting wrong.**
- Say "**OpenTofu framework**", never "OpenTofu engine" — Turf does *not* use OpenTofu's planner or
  execution engine, and "engine" misstates the product. Also never "upstream OpenTofu", just "OpenTofu".
- Turf produces the plan; the *agent* does not. Avoid phrasing that implies the agent thinks up a plan.
- The framing is "**the Terraform plan becomes the agent's TODO list**" (directional), not "the agent's
  TODO list is the plan".
- `turf up /path/to/config` is invalid syntax. The correct form is `turf -C /path/to/config up`; the
  site prefers showing `cd path/to/config && turf up`.
- Don't promise undo/rollback — Turf doesn't support it.
- Say "Local AI models and GPU clouds", not "local models". Say "OPA policy checks" for the policy example.
- Unshipped capabilities are framed as "coming soon", never as gaps or absences — **at the
  capability level** (the Pillars grid, the compatibility matrix). The five *use-case narratives*
  are deliberately written present-tense with no shipped/coming-soon distinction (decided
  2026-08-25; the site is forward-looking because development is fast).
- **Restate is named where the engine is described** (Eron, 2026-10-18: "we should be proud to be
  using Restate"; this reversed the earlier never-name rule). `/engine/` carries a paragraph in
  Restate's own words (from docs.restate.dev), linked to restate.dev, with an attribution line beside
  the NVIDIA note, and the engine rows of `/compatibility/` ("Where Turf is ahead") name it;
  `/telemetry/` and `install.sh` name restate-server as before. Home and the use-case cards keep
  capability framing ("the cloud API is the ceiling", "thousands of resources per stack", "durable
  runs") and link `/engine/`. Internal names (RocksDB, HCP, virtual objects, partition processors)
  stay out; "journal" only as Restate itself describes durable execution. Nominative use only: no
  Restate logo, no implied endorsement.
- **Rounds, approval points and turf actions are the 1.0 vocabulary; 1.3 adds the plan gate.**
  Say "round", never "phase"; the engine applies the approved plan, and the agent (and the user)
  intervene at approval points and at turf actions. Since 1.3 every round has two stops: the
  **plan gate** (`awaiting_plan`), where a start verb (`up`, `destroy`, `refresh`, `import`,
  `invoke`) or the last apply leaves the round and `plan` plans it (choosing `refresh` and
  `replace` for that round), and the **approval point** (`awaiting_approval`), where `apply` with
  the plan's digest approves it, or `apply` with `decline` declines it. There is no auto-approve. Never "effect", "one effect at a time", `apply_all` or `effect_apply`:
  those described the pre-1.0 engine. Plots (`.tfplot.hcl`, `declare_*`, `config_promote`) were
  retired 2026-10-04: the agent writes ordinary `.tf` files. `turf_confirm` is gone: a question for
  the user is a `turf_action` whose prompt says to ask.
- **"Drop-in replacement" never leads** (de-emphasized 2026-08-25; greenfield-first). Compatibility
  is a supporting message: say "Terraform-compatible" or "standard Terraform". The provenance line
  ("independent product built on the OpenTofu framework") stays. **Never imply a migration from
  Terraform** (Eron, 2026-10-21): the reader is more likely coming from a console or a GitOps
  controller, so no "keep what you run", "your existing configurations", "estate" or "brownfield";
  say "start anywhere", "from the console to configuration" (the agent writes the HCL, `import`
  brings what exists under management). **"Sync" is the word for Helm**: every `helm_release` is a
  true Helm release, installed and upgraded through Helm itself, Helm hooks included, visible to
  `helm list`; a GitOps controller is never named.
- **"Approval point", never "approval gate"**, on home and `/use-cases/` since 2026-10-20 (the launch
  plan's rule; the older demo pages still say "gate"). "Plan gate" (1.3) names the stop before a
  round's plan and nothing else; never use "gate" for the approval point. **"Hook" is allowed again since 2026-10-21** (Eron
  retired the no-hook rule: "Resource lifecycle hooks." heads the actions band; Helm hooks are Helm's
  term). **"TACO" appears nowhere new**: the platform story is "your ops environment" — git repos,
  registries, centralized secrets, centralized policy, state in your backend — with Scalr, Spacelift,
  Artifactory, GitHub and GitLab named nominatively as options, under the marks note at the foot of
  `/use-cases/`. **Scale-out copy carries no benchmark, multiple or wall-clock figure**: say refresh,
  plan and apply fan out per resource and the cloud API, not the tool, is the ceiling. More than one
  engine replica is shipped in 1.2 (turf-engine D85: a placement fact, any step lands on any replica;
  no throughput figure was measured, so still no multiple); per-provider flow control stays `coming
  soon` (one provider instance per region, account or alias, per replica).

**Tone.** No lean-startup vocabulary in public copy — in particular avoid "pain" / "pain point". Do not
imply existing customers, pilots, partners, or a team the company doesn't have: seeking pilot users
is fine, naming one is not. Since 2026-10-14 the launch is Turf 1.0, "available now": never "beta",
"alpha", "design partner", "evaluation license", "on request" or "waitlist" in copy (the 30-day
"evaluation" of the 1.5 terms is fine; an "evaluation license" is not a thing we offer), and the
license terms are stated where "Content provenance" below says, nowhere else. Page `<title>`s are
Turf-leading (`Turf — …`).

**Locked messaging.** The hero headline is "**One tool, from metal to workload, at fleet scale.**"
(Eron's line, adopted 2026-10-20 with the home redesign as "One plan, …" and changed to "One tool" on
2026-10-21: a convergence is a series of plans from one configuration, so "one plan" misled; it superseded "The infrastructure engine
built for AI agents." of 2026-08-25, which the org profile and the paper's back page still carry
until they are re-done, and before that "Control your infrastructure AI with Terraform plans."). The
eyebrow is "A new infrastructure-as-code engine · built on OpenTofu" and the lede opens "Turf™ is a
new engine for infrastructure as code". The rotating headline phrase is retired. Home draws the line
the redesign exists for — not an automation platform over Terraform, not an agent wrapper, a new
engine under both, headed "Not a layer over Terraform. A new engine, with superpowers." (Eron,
2026-10-21; `components/WhyEngine.astro`: most platforms and agent tools shell out to
terraform or tofu, Turf replaces that tool with a durable, scale-out, interactive engine; the engine
map and run timeline figures) — without
naming a competitor. The five home cards
are the five **use cases**, factored by the job (GPU clouds · managed services on Kubernetes fleets ·
products that install themselves · your ops environment, Turf's engine · the ultimate infrastructure
agent), each with a Day 1 and a Day 2 on `/use-cases/`; the **five positioning pillars** of
`headquarters/marketing/use-cases.md` remain the message set behind them, and that touchstone doc
(messages, audiences, proof points, approved phrases, what not to say) is where any copy round
starts. Treat the headline as fixed unless the user reopens it.

## Constraints that are easy to violate

- `compressHTML: false` in `astro.config.mjs` is intentional — Astro's default whitespace trimming
  glues words together when a `<strong>`/`<a>`/`<code>` wraps onto its own source line. Don't re-enable.
- **Literal `{` / `}` inside `<pre>` must be escaped as `&#123;` / `&#125;`.** Astro parses them as JSX
  expressions and the build dies with a hard `CompilerError`. Every HCL/JSON sample on the site
  (`get-started`, `compatibility`, `demo`) is written this way.
- **Internal route links must end in a trailing slash** (`/get-started/`, not `/get-started`). The
  build emits directory routes, so the canonical and the sitemap both carry one, and GitHub Pages
  301s anything else — a slashless link costs a redirect on every click and every crawl.
  `trailingSlash: 'always'` makes the dev server fail on it rather than let it through. Asset paths
  (`/fonts/…`, `/console/….png`) and anchors (`/#product`) must *not* get one.
- **Stable off-site URLs are Astro `redirects`** in `astro.config.mjs`: `/discord/` and `/feedback/`
  go to the Discord invite (`DISCORD_INVITE`, the only place it lives: rotate it there, never in a
  page), `/newsletter/` to `buttondown.com/turf`. `/license/` redirects to the current version of
  the license terms, `/license/v1/`. The static build emits a meta-refresh page per
  route and the sitemap `filter` keeps them out. READMEs, the papers and the turf CLI print the
  `turf.build/...` form, never the invite. `pages/community.astro` is the channel map (Discord for
  questions and ideas, GitHub Issues for bugs and feature requests, the newsletter, email); its copy
  of record is `headquarters/marketing/contact-us.md`. GitHub Discussions are not a channel.
- The sitemap's per-page `lastmod` comes from `git log` inside `astro.config.mjs`, which is why the
  deploy workflow pins `fetch-depth: 0`. Under the default shallow checkout `git log` returns nothing
  for most paths and every lastmod silently disappears in CI while still working locally.
- `public/llms.txt` is public marketing copy under all the voice rules below — update it when routes,
  use cases, or the headline change. `public/logo.png` exists only as `Organization.logo` for JSON-LD;
  no page loads it.
- `public/CNAME` carries the custom domain into every build. Deleting it breaks the apex domain.
- There is no `base` in the Astro config, so assets are root-absolute (`/_astro/`, `/fonts/`). The
  site only works served from a domain root — a `turfbuild.github.io/website/` preview 404s its assets.
- The footer trademark fineprint must appear on every page — it lives in `Footer.astro`, so don't
  bypass the layout.
- If you touch dependencies, regenerate the lockfile cleanly
  (`rm -rf node_modules package-lock.json && npm install`). A lockfile from a targeted
  `npm install <pkg>` on macOS omits Linux-only optional native deps and CI's `npm ci` fails EUSAGE.
- `dist/` is build output listed in `.gitignore`; never hand-edit it.
- **Papers live in `public/papers/`.** `public/reference-architectures/turf-neocloud-reference-architecture.pdf`
  is a symlink to the `papers/` copy, kept so the first URL still works (GitHub Pages can't redirect a
  PDF); the build writes a real file at both paths. Replace a new version in `papers/` only, and never
  delete the symlink. Links we share go through Scarf, `https://get.turf.build/papers/<file>.pdf`, which
  counts the click and redirects to `https://turf.build/papers/<file>.pdf`. Our own pages may tag the
  link (home's banner adds `?src=home-banner`; Scarf stores the query and passes it through the
  redirect); links in other people's files stay plain. `pages/reference-architectures/metal-to-tokens.astro` is the
  first paper's page (at `/reference-architectures/` until 2026-11-16): its abstract, at-a-glance ideas, chapter list and marks note are the text of record,
  `headquarters/marketing/launch/refarch-neocloud.md` (the intro, "At a glance", the chapter titles
  and the Marks section), so a new paper version means re-checking the page against it. Its
  download button is the Scarf link with `?src=refarch-page`; the home banner linked the page until
  the 1.0 release, and the Datacenter card, the footer and `/engine/` link it.
  `public/papers/turf-neocloud-reference-architecture-cover.jpg` is page 1 of the PDF
  (`qlmanage -t -s 1600` on the PDF, `sips -Z 960`, then JPEG at quality 82); re-render it when the
  cover changes.
  The second paper, *Pull Request to Production* (2026-10-31), follows the same rules at
  `pages/reference-architectures/pull-request-to-production.astro`, `public/papers/turf-pull-request-to-production.pdf`
  and `-cover.jpg`, text of record `headquarters/marketing/launch/refarch-cicd.md`, download tag
  `?src=refarch-cicd-page`; the paper pages cross-link in an "Also" line.
  The third, *Agentic IaC for Platform Teams* (2026-11-16, Turf on kagent 1.0; until v0.6 it was
  *An Agentic Infrastructure Control Plane* at `/reference-architectures/agentic-infrastructure-control-plane/`,
  which is now an entry in `REDIRECTS`, and `public/papers/turf-agentic-infrastructure-control-plane.pdf`
  is a symlink to the renamed PDF: never delete either), is
  `pages/reference-architectures/agentic-iac-for-platform-teams.astro`,
  `public/papers/turf-agentic-iac-for-platform-teams.pdf` and `-cover.jpg`, text of record
  `headquarters/marketing/launch/refarch-kagent.md`, download tag `?src=refarch-kagent-page`; its page
  carries the paper's Figure 1 (KagentFigure) and the Run it commands, which must match the
  turf-kagent README.
  With the third paper `/reference-architectures/` became the index of papers
  (`pages/reference-architectures.astro`, download tag `?src=papers-index`) and *Metal to Tokens*
  moved to `/reference-architectures/metal-to-tokens/`; links shared to the old URL land on the index.
  The papers are described once, in `src/data/papers.ts`, for the index and for the home band
  `components/Papers.astro` (2026-11-07; download tag `?src=home-papers`); its abstracts follow the
  paper pages. The nav's "Papers" goes to the index. A fourth paper is a new entry there, a page, a
  PDF and cover, a sitemap row in `astro.config.mjs`, a line in `public/llms.txt` and the footer.
- There is no mobile hamburger menu — below 860px `.nav-links a:not(.btn)` is hidden and only the CTA
  shows. Adding a nav link means it's desktop-only unless you also add it to the footer sitemap.
  The nav since 2026-11-07: Docs · Demos (`/demo/`) · Papers (`/reference-architectures/`; the home band `/#papers` until 2026-11-16) · Compatibility · Use cases ·
  Pricing · Contact · the CTA; "How it works" left it (`/#product` still lands, on WhyEngine), and
  the hero's CTA row is Try Turf free · Read the docs · Pilot program.

## Content provenance

`pages/compatibility.astro` was rewritten for 1.0 on 2026-10-18: the strengths table first ("Where
Turf is ahead": durable runs, encryption at rest, OpenTelemetry, provider calls that scale out,
Terraform actions with overlays, turf actions, multi-round convergence — Eron's list, in that
spirit), then the three-way matrix. Its sources, in order: turf-engine's refusal list
(`turf-engine/engine/tier2.go`, `refusedConstructs`); the deployment and authoring skills' reference
files as the 1.0 server ships them (`doof/internal/skills/content/{deployment,authoring}/references/`:
divergences, deferrals, imports, workspaces, lifecycle, actions, variables, providers, data sources);
the internal conformance report `doof/docs/development/analysis/language-feature-conformance.md`
(its 2026-10-08 "v1" entry; rows it did not re-verify are historical); the rc.1 acceptance pass
(`headquarters/research/rc1-acceptance-2026-10-17.md`); and Restate's docs for the engine rows. The
baselines are Terraform 1.16.x (October 2026) and OpenTofu 1.13.x (September 2026), re-grounded
against the changelogs (Terraform has no `-exclude`; OpenTofu has no action blocks): re-ground them
before each publish. `-target`/`-exclude` are divergences by design, not "coming soon"; the
encryption row carries the honest clause that state encryption protects the backend's statefile, not
the engine's store. When syncing from the report: strip `FU-####` ids, `internal/…​.go:NNN` code
anchors, and design-doc paths; the "Known divergences" section was removed on purpose (inaccurate
and off-message) — don't reinstate it.
On 2026-10-26 the Turf column moved to 1.1 against the 1.1 server's skills and the conformance
report's 2026-10-24 entry: `lifecycle.prevent_destroy` honored, a local module source outside the
configuration admitted, `path.module`/`path.root` spelled relative to the root. The baselines stayed
at Terraform 1.16 and OpenTofu 1.13 that day; Terraform 1.17.0 (2026-10-21: variables and locals in
`required_providers`, `-minimal-refresh`, Terraform Policy GA) is the next re-ground.

For 1.2 (prepared 2026-10-27, to publish with the release) the Turf column moves to 1.2 against the
conformance report's 2026-10-27 entry: a child module's output may be declared `ephemeral` (engine
D86; a root output may not, upstream's own rule), and the `output` row goes to ✅ with its one
residual, an output `precondition`, named in the note. The same change drops "`depends_on` on an
output" from the refusals, stale since 1.0.1 (engine D78). 1.2 also lets the engine run as more
than one replica behind one restate deployment (engine D85, turf-engine#174; the kagent example's
`replicas: 2` is turf-examples#40). The strengths table was re-cut for it: it leads with
"Resumable plan and apply" (was "Durable runs") and "Provider calls that scale out", which now
names replicas; the home-page fan-out figure's nodes 2 and 3 are shipped, the valves still `coming
soon`. The one replica limitation the page carries is a fact in the matrix's `module` row (a source not
pinned to one revision that two replicas fetch differently fails the round and names the module,
until it is pinned: the check is at fetch time against the plan's digest, so a replica whose
cache predates the plan's fetch mismatches too); the operator caveats (same
`--data-dir`, replicas roll together, finish in-flight rounds before a minor) are the kagent
README's, not the page's. Same pass: "Turf actions" became "Agent hooks" (a generic heading;
`turf_action` stays in the note), and the convergence row credits Terraform Stacks' convergence
checks (developer.hashicorp.com/terraform/cloud-docs/stacks/deploy/runs: a replan after every
applied step until the plan is empty; hosted Stacks only — the page says "HashiCorp's hosted
platform", since "HCP" is on the stay-out list above), says Terraform's own deferral is an
experiment in alpha builds only (the 1.16 and 1.17 changelogs' EXPERIMENTS block: `-allow-deferral`
is not in a stable release), and corrects OpenTofu's mark to ➖: OpenTofu stopped sending
`DeferralAllowed` in 1.11.4 and has no deferral, so "provider-driven" was never true of it.

For 1.3 (prepared 2026-10-30, to publish with the release) the Turf column moves to 1.3 against the
conformance report's 2026-10-28 entry: provider-defined functions go to ✅ (engine D88,
turf-engine#176, turf-mcp-server#204). The note names what is called (a provider's own functions and
the built-in `terraform` provider's three), that a module calls only what its own
`required_providers` declares, that the apply calls the version the plan resolved, and the one
divergence a user can meet: each call goes to the provider unconfigured, Terraform's rule, where
OpenTofu calls the configured one, so a function a provider registers only once configured is not
found. The baselines stayed at Terraform 1.16 and OpenTofu 1.13.

The plan tool (1.3, engine D89 and D90, turf-engine#177 and #178, turf-mcp-server#205–#209) moves
four rows of "Plan / apply options & workflow". `-refresh=false` and `-replace` are `plan`'s
arguments, chosen round by round at the plan gate, no longer the start verb's. `-auto-approve` goes
to ⛔ (the server refuses `auto_approve` by name): a round with changes is approved by `apply` with
its plan's digest (a round with nothing to apply needs none), and the CLI's `--yes` answers the
agent's confirmations for the user as each plan comes, a destroy's included, never in advance. The saved-planfile round-trip goes to ✅:
a start verb with `plan_only` ends `planned` and the engine keeps the round's plan as a planfile
for 24 hours, which `apply({ workspace_alias, planfile, plan_digest })` applies, possibly from
another server with its own credentials (`--tier`), after checking the state, the configuration
and the digest have not moved. It is engine-held, not a `.tfplan` file on disk, and the note says so.

For 1.6 (prepared 2026-11-29, to publish with the release) the Turf column moves to 1.6: the base
moves from OpenTofu 1.12.9 to 1.13.10. Sources: the OpenTofu 1.13.10 CHANGELOG, turf-engine's
`engine/tier2.go` (the symbol-library refusal) and the fork's OCI install tests. What it adds:
a `convert` and `assume*` row (Terraform ➖, from its function index: neither exists), a symbol
libraries row (OpenTofu ✅, a feature only in OpenTofu; Turf ➖, not supported, never ⛔: Eron
2026-11-29, red reads as a problem; the language block that enables it goes unmentioned), and an OCI registries row (Terraform ➖, from its CLI configuration and
module sources docs: no `oci_mirror`, no `oci://`). The `module` row names OCI sources and an OCI
digest as a pin, the encryption row names the three 1.13 key-provider options, and the
`prevent_destroy` row says "as OpenTofu honors it", with no version. OCI credentials are their own
thing: `TF_TOKEN_<host>` and `turf login` never apply, and a Docker credential helper works. The
`credentials_helper` block works for host tokens too (the fork reads it); the only limit is that
`turf login` does not store a token through one. Never write "credentials helpers are not
supported". The baselines stayed at Terraform 1.16 and OpenTofu 1.13.

Gaps against Terraform 1.16 (2026-12-05, true of Turf 1.6, so on the page at once): three rows,
each Terraform ✅, OpenTofu ➖, Turf ⛔. An `import` block in a child module (Terraform 1.16,
hashicorp/terraform#38352) sits after the `import` block row, whose note lost its parenthesis about
1.16; `type` on an `output` (Terraform 1.15) after `output`; `terraform_data`'s `store` block
(Terraform 1.16) after `resource`, since no row scores the built-in resource. The scoring rule
(Eron, 2026-12-05): a construct inside the Terraform baseline's language that Turf lacks is a
defect and scores ⛔ in the Turf column, without lowering the version the page claims; a construct
only another lineage has scores ➖ in the column that lacks it, which is why symbol libraries stay
➖. By the same rule the List resources row (Terraform 1.14) moved from Turf ➖ to ⛔; its note
is unchanged. None of the three is scheduled, so no note says "coming soon". Sources: the Terraform 1.15 and
1.16 changelogs, `terraform providers schema -json` on 1.16.2, `tofu validate` on 1.13.10, and the
fork's import refusal (`internal/configs/config_build.go`). The docs carry the same three with
their remedies in `docs/…/authoring/differences-from-terraform.mdx`, under "Refused constructs".
For 1.7 (prepared 2026-12-05, to publish with the release) the `store` row goes to ✅ (Terraform
1.16's semantics, built in turf-engine#242 from Terraform's docs and black-box runs, never its source),
and the docs table drops it, leaving two refused constructs.

`pages/telemetry.astro` mirrors turf's public `docs/telemetry.md`
(`github.com/turfbuild/turf`) field for field: every field, value, switch and precedence rule is
copied exactly, and only the layout is the site's. When the engine's telemetry schema changes, the
doc changes first and this page second. It is a disclosure, so it names restate-server and the
`restate_version` field as the engine reports them, the one site page where Restate is named
(launch plan §4.2, decided 2026-10-16). Turf LLC keeps events 24
months, a promise `turfbuild/turf-telemetry` keeps with a storage expiry (`retention_days`): change
both together. Events are not shared: the license terms (Standard Terms 1.3) allow disclosing
usage data only in aggregate.

**The license terms have a single source** (since release 1.5, 2026-11-23). From 1.5 Turf ships
under the Turf Community Edition License 1.0, a public cover page on the Common Paper Software
License Agreement Standard Terms 1.1, accepted by an explicit act (`turf license accept`, the CLI's
first-run prompt, or `TURF_ACCEPT_EULA=yes`).
- **The text** is `src/content/license/v1.md`: byte for byte the `LICENSE` file every release
  archive ships. `pages/license/v1.astro` renders it at `/license/v1/` and fails the build if the
  rendered words differ from the file's (which is also why `astro.config.mjs` turns smart
  punctuation off). Never retype, reword or reflow the terms; replace the file with the shipped one.
  A version of the terms never changes at its URL: a new version is a new file, a new page
  (`/license/v2/`), a new `WEIGHTS` row, and the `/license` redirect moved to it.
- **The plain-words summary** is `pages/licensing.astro` (`/licensing/`): who uses Turf free, the
  Community limits, the 30-day evaluation, the pilot, commercial licenses, how to accept, and that
  releases 1.0 to 1.4 remain under the PolyForm Noncommercial License 1.0.0. Every rule on it comes
  from the text; change the text first, then the page.
- **The limits' numbers** (workspaces, resources, GPUs, the small-business thresholds, the 30 and 90
  days) appear on those two pages, and `/pricing/` carries the two limits (10 billable workspaces,
  32 GPUs) and the billable-workspace definition in `/licensing/`'s words; the docs install page (`docs/…/start/install.mdx`) may
  carry them if it ever needs to, and today it links instead. Every other surface uses the license
  line and links: "Turf is free for individuals, education and small businesses within the
  Community limits, under the Turf Community Edition License 1.0. Government and larger
  organizations need a commercial license, and any organization can evaluate Turf in non-production
  for 30 days." Its short form drops the license's name or the evaluation clause; the words do not
  otherwise vary. It is in both footers, the announcement strip, the pilot band
  (`components/Partner.astro`), `/get-started/`, `/engine/`, `/contact/`, the papers index and the
  three paper pages, `public/llms.txt`, the docs install and CLI overview pages, and release 1.5's
  notes.
- **The notice** that the binaries, the installer and the MCP server print is fixed, word for word
  (line breaks may follow the medium): "Turf is proprietary software. To accept the Turf license
  terms (version 1.0, https://turf.build/license/v1/), run `turf license accept` or set
  TURF_ACCEPT_EULA=yes. Free for individuals, education and small businesses within the Community
  limits. Government and larger organizations need a commercial license." The docs quote it where
  a reader meets it (`start/connect.mdx`, `cli/troubleshooting.md`); `public/install.sh` prints it.
- **Never write copy that accepts for the reader.** No install command, client configuration or
  manifest shows `TURF_ACCEPT_EULA=yes` without the sentence beside it saying that setting it
  accepts the terms at https://turf.build/license/v1/; a Kubernetes manifest shows the `env` entry
  commented out, with that explanation.
- **Still true, still said**: one binary, no license key, "No license server and no update check"
  (`/security/`, the air-gapped page). Never call Turf as a whole "open source": the `turf` CLI's
  source is open under MPL-2.0, and Turf as it ships is proprietary. **Prices appear on
  `/pricing/` and its `llms.txt` line only** (since 2026-11-27):
  Community (free within the limits), Starter ($5,000 a year up to 50 billable workspaces, $10,000
  up to 100, limited support), Standard ($30,000 a year with 100 included, then $100 a workspace to
  500 and $50 to 2,500, business-hours support), and a contact column, AI infrastructure &
  Enterprise (per GPU server, 24x7, sovereign and air-gapped delivery), with no numbers. Every paid
  button is "Talk to us" to `licensing@turf.build`. Other pages link `/pricing/` and state no price.
  No discount or other price term goes on the site beyond these, and still no `offers` in
  JSON-LD. The Common Paper Pilot Agreement (free, 60 days) and the
  commercial Software License Agreement paragraphs and `licensing@turf.build` are as they were
  before 1.5, and the telemetry sentence stays byte-identical to
  `headquarters/marketing/licensing.md`'s (a launch hard line).
- **Release pages 1.0 to 1.4 keep their published license line** (PolyForm Noncommercial 1.0.0):
  that was their license. "PolyForm" appears there and in the "Releases 1.0 to 1.4" section of
  `/licensing/`, and nowhere else on the site.

`/get-started/` is the download page (launch plan D22, closed 2026-10-18; there is no `/download/`
route, and posts and listings link `/get-started/`), so step 1 of its install flow carries the
license line, the two install lines and the telemetry sentence, and its "The license" subsection
(`#accept`) what happens until the terms are accepted. Step 2 is the first deploy.

**The install copy is npx-first** (since release 1.5, 2026-11-26), **and accept-first** (since
2026-11-26). The lead block on every surface (the hero and the footer band, `/get-started/` step 1,
the docs install and connect pages, `public/llms.txt`, release 1.5's notes) is two lines, in this
order:

```
npx -y @turfbuild/turf-mcp-server license accept   # downloads Turf, about a minute, and accepts the terms
npx add-mcp@2 @turfbuild/turf-mcp-server --name turf -g
```

The hero and the footer band show both lines without the comment, and the terms link is beside the
block everywhere else ("read the terms first"). The order matters: the first download is about
230 MB, and done by a client starting the server it can fail (on 2026-11-26 npm hit `ECOMPROMISED`
writing restate-server, left a half-written install in `~/.npm/_npx`, and the client's retry reused
it). Done in a terminal, the agent's first start is quick. So never advise "reconnect once" after a
failed first start (a reconnect reuses a broken install): the advice is to turn Turf off in the
agent, run the first line in a terminal and let it finish, then reconnect. An interrupted install
says "… is installed without its binary" (the npx launcher, from 1.5.1); the docs troubleshooting
page has the entry. Homebrew comes second, described by what it adds
(the `turf` CLI and an engine that starts at login), with `brew services start turf` as an optional
last line; the install script is third. Those lines, the four client commands and the JSON entry are
the same bytes wherever they appear. Keep `@2`, never show add-mcp's own `-y` (`npx -y` is npm's),
and say "macOS 13 or later or on Linux" (Turf 1.6 is built with Go 1.27, whose floor is macOS 13
Ventura; Linux is unchanged, and Turf ships no 32-bit builds) with no Windows claim either way. The server starts the engine when a tool
first needs it: never write that the Homebrew service is required or that the server never starts
the engine, and never imply provider credentials need no setup: point at
`docs/…/environment/provider-environment.mdx` (an engine the server started has a small fixed
environment; credentials in their usual files need nothing set; a variable a provider needs goes in
the `env` of Turf's entry with `TURF_PROVIDER_ENV` naming it, and the server sends it with each run;
a configuration's own settings go in its `mise.local.toml`; `turf.env` is for what the engine
itself needs). Never write that an entry's `env` does not reach providers, and never show a secret
on the `--provider-env` flag. An engine setting
passed through an agent's entry (`DO_NOT_TRACK=1`, `TURF_MISE=off`, …) takes three steps, and a page
that gives the setting gives all three or links them: the `env` of Turf's entry in each agent that
has one, reconnect the agent, then `engine stop`. On `/get-started/` the telemetry sentence stays
byte-identical to `headquarters/marketing/licensing.md`'s (the launch hard line), and the npx
reader's way is its own paragraph after it, with the steps at `/telemetry/`. A command given to an
npx reader is spelled `npx -y @turfbuild/turf-mcp-server …`;
`turf console`, `turf login` and `turf telemetry off` come with the CLI (Homebrew or the script).
The behaviour of record is turf-mcp-server's README. In the docs, the tabs that depend on the install share
`syncKey="install"` and the labels `npx`, `Homebrew`, `One script`.

`pages/engine.astro` is the Turf 1.0 announcement (launch plan §3, §8). Its sources, in order: the
launch paragraph and the two-layer frame from `headquarters/marketing/launch-plan.md` §1 and §3;
the ten engine points and the three-ecosystems chapter of *Metal to Tokens* (`refarch-neocloud.md`,
"The Turf engine" and chapter 9, whose counts are the paper's, dated October 2026); the 1.0
acceptance pass (`headquarters/research/rc1-acceptance-2026-10-17.md`) for "What's in 1.0"; and
the license line (see above) under the CTAs. The headline is launch plan D2's
first candidate ("Turf 1.0 is available now."). The NVIDIA quotation is AICR's README ("Not a cluster
provisioner or lifecycle management system"), so the page carries the NVIDIA marks note. Its
`TechArticle`'s `datePublished` is 2026-10-18, the day the release and the page went live. Home's
`SoftwareApplication` carries `softwareVersion` and `releaseNotes` → `/engine/` from the release on.

`public/install.sh` is the installer behind `curl -fsSL https://get.turf.build/install.sh | bash`
(the line the PDF prints from v0.20; `get.turf.build/install.sh` is the Scarf file package
`turf-install-script`, which counts the fetch and redirects to `turf.build/install.sh`, the
script itself). It is POSIX `sh`, a static asset (no trailing slash),
and nothing in the build checks it: run `shellcheck -s sh` and `dash -n` on it before pushing. With
Homebrew it installs `restatedev/tap/restate-server turfbuild/tap/turf`, both named because
Homebrew 7 refuses an unnamed formula from a second third-party tap, and starts the service;
without, it unpacks the release archive and restate-server into `~/.turf/bin`, and the user runs
`turf-mcp-server engine run`
(launch plan D17, decided 2026-10-16). Until a release with the engine is Latest on
`turfbuild/turf`, it prints "Turf 1.0 isn't available yet" and exits 1. It copies from other repos,
so change it when they change:
- the release gate reads `checksums.txt` for `turf_<tag>_<os>_<arch>.tar.gz` and a
  `turf-engine-<os>_<arch>` line (turf's `.github/workflows/release.yml`);
- `RESTATE_VERSION` and its four sha256 pins are the restate-server the engine is tested on (doof
  CI); bump them together, from the `.sha256` files on Restate's GitHub release;
- `resolve_telemetry` is doof's `telemetryconf.Resolve`, and the `engine status` lines it reads
  come from doof's `cmd/turf-mcp-server/engine.go`;
- its license lines (the comment and `header()`) are the notice above, word for word; its telemetry
  sentences come from `headquarters/marketing/licensing.md`. It names restate-server, as install
  surfaces may (launch plan §4.2, D18).

`pages/demo.astro` mirrors the kind-crd example at `turfbuild/turf-examples`; the round labels and
changes shown in the HCL diagram are exactly what `turf up` computes, so they must be re-checked
against a real run rather than hand-authored.

**The site carries no recordings** (Eron, 2026-12-14). The pre-1.0 takes (kind-crd 2026-08-06, Scalr
2026-08-10) were obsolete and misleading, so the players, `public/demos/` and the `/demo/scalr/` page
were removed; `/demo/scalr/` is an entry in `REDIRECTS` to the example, because released `/guide` skills
print that URL. New recordings come from `headquarters/recordings/render.sh` (the Scalr `setup` still
pins OpenTofu 1.12.5 and must be unpinned first). When they land: a webm+mp4 pair with a poster PNG
each, on `/demo/`, and a `VideoObject` node per video through `jsonLd`, its `duration` from `ffprobe`
and its `uploadDate` the full `git log --format=%aI` string (Google rejects a date with no timezone).

**Continuous drift detection** (2026-11-15; it shipped in Turf 1.5, whose notes are
`/docs/releases/1-5/`. The copy was written before the release was decided, so the bands carry no
version; the announcement bar is the license's, and `llms.txt` says "Since 1.5"). Sources: turf-engine's
continuous-drift design as built and the deployment skill's drift reference
(private repos: no internal name is carried over). What exists and may be said in the present
tense: the sweep for any provider, confirm and classify, notices,
`watch`/`status`/`drift` over MCP, the console's Drift tab, the scoped plan (`refresh_drift`), a
webhook. **The in-cluster watcher is coming soon** (Eron, 2026-11-26): the sweep is the one signal
that ships, and the component that reports changes in a Kubernetes cluster as they happen lands
later. It is a "watcher", by name the "Turf watcher for Kubernetes" (never "Turf Kubernetes watcher";
"feed", then "sensor" until 2026-11-30, were its earlier names; its artifact is `turf-watcher-kubernetes`); any sender of signals is a "source". At the capability level it carries the site's
coming-soon markers (the pill in the home band's ticklist and on its `/engine/#drift` beat, the tag
in DriftEngineFigure, "coming soon" in the compatibility note and `llms.txt`), with no version and
no date; the fleet use case's Day 2 beat names "a watcher in each cluster" in the present tense, as
use-case narratives do. An example notice's `source` is `"sweep"`. Never implied: the engine applying a fix on its own (it detects and notifies; "Nothing runs
off-plan"), event feeds for cloud audit logs, object-level drift inside a Helm release, or a watch on
Helm releases at all (the sweep reads a `helm_release` through its provider). No number or speed
claim: "as it happens", "between plans", never "in seconds". "GitOps controllers" is the generic
term; none is named. The band's lede must not read as a plan on a timer or a wrapper that runs
Terraform: Turf's engine keeps watch and wakes the agent only when something really changed. The
grid's lede says "drift caught between plans" and leaves "watch" to the band; the band's headline,
"On watch, between plans.", carries "between plans", so its lede does not repeat the phrase, and the
band names "a Terraform provider" once, in the lede's opening line. The
grid's lede lists drift among "what neither does in full", never "neither has": the matrix
scores Terraform ◑ on that row. The surfaces: the home band and its grid tile, the day-2 exchange in the agent
band (illustrative: the AWS provider plans an ElastiCache engine downgrade as a replacement, so a
revert goes to a person), the Day 2 beats of use cases 01 to 04, `/engine/#drift`, one strengths row
and two workflow rows on `/compatibility/` (HashiCorp's health assessments described from
developer.hashicorp.com/terraform/cloud-docs/workspaces/health: a speculative plan per workspace on a
schedule, notifications, nothing modified; `-minimal-refresh` is Terraform 1.17), and `llms.txt`.
The docs pages are `/docs/concepts/drift/` and `/docs/using/drift/`; the watcher has no docs page
until it ships, so nothing links one.
Still to come: a console still of the Drift tab from a real run (the grid tile's right half, and
under the home figure), and a `/demo/` hub entry once a recording exists. The compatibility page's
Turf column, with its description and eyebrow, moved from 1.3 to 1.5 on 2026-11-16, and to 1.6 on
2026-11-29 (prepared, to publish with the release).

## Working style the user expects

Build, then **pause for a local preview before committing** — the user reviews the rendered page and
says "publish" explicitly. Deploy is just a push to `main`.

## Regenerating the OG image

`public/og.png` (1200×630) is rasterized from `scripts/og.svg`, authored on a 1200×1200 canvas with
content in the middle 630-row band:

```bash
qlmanage -t -s 1200 -o /tmp/ogout scripts/og.svg
cp /tmp/ogout/og.svg.png public/og.png
sips -c 630 1200 public/og.png
```

The README also carries the one-time GitHub Pages + GoDaddy DNS go-live runbook and the Buttondown
newsletter setup — consult it before touching hosting or the footer subscribe form.
