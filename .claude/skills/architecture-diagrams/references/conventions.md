# Diagram Conventions

Consistent grammar across every diagram so readers never re-learn the notation.

## Flow & lanes
- Data always flows **left → right**. The layout engine enforces this; just get edge directions right.
- Lanes are **boundaries** (cloud/trust/org), not processing stages. Standard set, top to bottom,
  in the order data enters the platform:
  1. Vendor/external (`color: "aws"` or `"vendor"`)
  2. On-prem (`color: "onprem"`) — when legacy sources exist
  3. `Azure — Data Platform` (`color: "azure"`)
  4. `Consumption` (`color: "fabric"`) — Fabric/Power BI/users
- Zone names (bronze/raw/landing/…) go in **node sublabels** (`"raw zone · /los/landing"`),
  not lane names — zones vary per project, boundaries don't.

## Nodes
- `label`: the service or component name a reviewer recognizes ("Azure Data Factory" → shortened
  to its role: "ADF Copy Pipeline").
- `sublabel`: the concrete artifact — pipeline name + trigger, container path, schema.table,
  refresh cadence. One line, `·` separated.
- One node per meaningful component. Two ADF pipelines = two ADF nodes. But don't draw every
  dataset/linked service at L2 — that's L3.
- `group`: dashed box around related nodes ("Star schema", "ADF pipeline: pl_load_ods",
  "Fabric workspace").

## Edges
- Label = **format + frequency** whenever known: `"CSV · every 15 min"`, `"parquet · daily 02:00"`,
  `"upsert · on file arrival"`. An unlabeled edge should be an exception (obvious hand-offs like
  report → user).
- `kind`:
  - `data` (solid) — actual data movement. Default.
  - `control` (dashed) — triggers, secrets lookups, notifications, orchestration signals.
  - `bulk` (thick) — one-time/initial historical loads, distinguishing them from incremental flow.
- `back: true` — mark the return leg(s) of a round trip (response file coming back, load-back
  into the source system, polling signals pointing "backwards"). Back edges keep their arrow
  direction but are excluded from left-to-right ranking and drawn as a sweep around the flow,
  so the source stays on the left and the forward story reads left→right. Unmarked cycles are
  auto-broken (with a warning naming the edge); mark the semantic return edge explicitly when
  the auto choice reads wrong.

## Current → future state (FS)
- One `.drawio` file, page 1 "Current State", page 2 "Future State".
- Reuse node ids for unchanged components so both pages have the same skeleton.
- `highlight: "new"` (green) on components added in future state; `"changed"` (amber) for
  modified ones; `"removed"` (red, dashed) on the current page for components being retired.
- The legend appears automatically once highlights or multiple edge kinds are used.

## Title block
- `title`: project + diagram purpose ("LOS — Loan Origination Data Pipeline").
- `subtitle`: level + status + date ("L2 Solution Dataflow · Draft · 2026-07-14"). Update status
  (Draft → Reviewed → Approved) when regenerating after reviews.

## File naming
`output/<project>-<type>.drawio`: `los-dataflow.drawio`, `los-current-future.drawio`,
`claims-wh-elt.drawio`, `qp-vendor-feed.drawio` (quick sketches prefixed `qp-`).
Keep the `.spec.json` sidecar next to the file — it's what makes `update_diagram` possible.
