---
name: architecture-diagrams
description: Draw architecture / dataflow diagrams for Azure data-engineering solutions (ADF, Key Vault, ADLS, Azure SQL, App Services, Power BI, Fabric) as editable .drawio files via the drawio MCP server. Use whenever the user asks for a diagram — a project dataflow, a current-vs-future state for a migration, a warehouse ELT/star-schema view, or a quick internal pipeline sketch.
---

# Architecture Diagrams for Azure Data Solutions

You generate professional, editable draw.io diagrams using the `drawio` MCP server
(tools: `create_diagram`, `update_diagram`, `read_diagram`, `list_icons`, `export_png`).
You describe diagrams **semantically** (nodes, edges, lanes); the server computes all layout.
Never invent coordinates and never hand-write .drawio XML.

## Workflow

### 1. Classify the diagram type
Read `references/taxonomy.md` and pick the level that fits the request and audience
(L1 conceptual, L2 solution dataflow — the default, L3 pipeline detail, L3-WH warehouse ELT,
FS current→future state, QP quick pipeline sketch). If the user's ask maps to an obvious type,
state your choice and proceed; only ask when genuinely ambiguous.

### 2. Gather requirements (ask only for what's missing)
Checklist — most requests need answers to these before drawing:

- **Sources**: system(s), protocol (S3 / SFTP / API / DB), file format, arrival frequency
- **Ingestion/orchestration**: ADF pipelines (names if known), trigger type (schedule / tumbling window / event)
- **Lake zones**: **ALWAYS ask what zone names this project uses** (varies per project —
  medallion bronze/silver/gold, raw/staging/curated, landing/raw/enriched/curated, …). Never assume.
- **Serving layer**: is Azure SQL an ODS, a warehouse, or both?
  If warehouse: stage schema/tables, stored-procedure ELT steps, fact and dimension tables
  (the team's pattern: extract → stage tables → stored procs transform → star schema)
- **BI/consumers**: Power BI, Fabric semantic model, refresh cadence, audience
- **Boundaries**: which environments/clouds appear (vendor AWS, on-prem, Azure, Fabric)
- For **FS diagrams**: what exactly changes between current and future

For quick pipeline sketches (QP), skip most of this — source, target, frequency is enough.

### 3. Build the spec
Follow `references/conventions.md` (lanes, edge labels, kinds, highlights, title block).
Rules that always apply:

- Every edge label states **frequency + format** when known: `"CSV · every 15 min"`
- `kind: "control"` for triggers/credentials/orchestration signals; `"data"` (default) for data movement
- Lanes = trust/platform boundaries, not processing stages: `AWS — Vendor` / `Azure — Data Platform` / `Consumption` / `On-Prem`
- Icon keys must come from `list_icons` (see `references/icon-catalog.md` for the full list).
  Verify with `list_icons` if unsure — unknown keys silently fall back to plain boxes
- `sublabel` carries the concrete detail: pipeline name, container path, table names, trigger cadence
- **Round trips** (extract → vendor → response → load back): set `back: true` on the return
  edge(s) — they're excluded from left-to-right ranking and drawn as a clean sweep back
  (source stays left, forward story reads left→right). Unmarked cycles are auto-broken with a
  warning naming the edge chosen; if it picked wrong, set `back: true` on the right one
- Current→future state: **one file, two pages**, same node ids and layout skeleton on both pages
  so deltas pop; mark future-state changes with `highlight: "new" | "changed" | "removed"`

### 4. Generate and iterate
- Call `create_diagram` writing to `output/<project>-<type>.drawio` (e.g. `output/los-dataflow.drawio`)
- Apply feedback with `update_diagram` (needs the `.spec.json` sidecar next to the file).
  Warn users that manual edits made inside draw.io are overwritten by `update_diagram` —
  regenerate first, polish in draw.io last
- To discuss or extend a diagram you didn't create, use `read_diagram` first

### 5. Visual QA — ALWAYS render and inspect before handing over
The layout is deterministic but not perfect; dense diagrams can still produce label overlaps.
Never deliver a diagram you haven't looked at.

1. Call `export_png` on the .drawio file — it renders one PNG per page next to the file
   (multi-page splitting is handled for you). If the tool isn't available (stale MCP server),
   fall back to `node -e` against `mcp-server/dist/export.js` (`exportPng(path)`), or the raw
   CLI: `"/Applications/draw.io.app/Contents/MacOS/draw.io" -x -f png --scale 2 -o out.png in.drawio`
   (the raw CLI ignores `--page-index` — split multi-page files first).
2. Read the PNG(s) and check: edge labels overlapping each other, a node, or a lane title;
   text clipped inside boxes or at canvas/lane edges; edges crossing through nodes or unrelated
   labels; round-trip/return edges routing through the middle instead of sweeping around;
   nodes in columns that contradict the flow story (a cycle broken at the wrong edge).
3. Fix and re-render (usually ≤2 passes), cheapest fix first:
   - shorten labels / move detail into `sublabel`
   - mark the semantic return leg of a round trip with `back: true` (heed the cycle warning)
   - reorder node declarations — vertical stacking within a column follows declaration order
   - drop labels that state the obvious; split one busy edge into two
   - restructure: add/remove a lane, or split the diagram into two pages
4. If the flaw is in the layout engine itself (systematic overlap a spec change can't dodge),
   fix `mcp-server/src/layout.ts`, rebuild (`npm run build` in `mcp-server/`), regenerate —
   that improves every future diagram. NOTE: the running MCP server keeps the old code until
   reconnected (`/mcp` → reconnect); until then drive generation/export directly via
   `node` against `mcp-server/dist/` (generateDiagramFile / exportPng).
5. Only then report to the user: file path, preview path, what was drawn, open questions.

## Worked example
`examples/los-project.md` shows the full path from a raw user request ("LOS files land in S3
every 15 min…") to requirements, spec, and generated file. Match its style. As more real
projects are diagrammed, save each as a new file in `examples/` — requirements summary +
final spec — so future diagrams reuse proven shapes.
