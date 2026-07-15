# Diagram Taxonomy for Data Solutions ("C4 for data platforms")

Pick the diagram level by **audience** first, content second. When one artifact must serve two
audiences, draw two pages in one file rather than overloading one diagram.

| Level | Name | Audience | Content & granularity |
|-------|------|----------|----------------------|
| **L1** | Conceptual dataflow | Business stakeholders, sponsors | Sources → platform → consumers in ~5–8 plain boxes. No tech icons, no service names — business names only ("Loan files from vendor", "Reporting"). No lanes needed. |
| **L2** | Solution dataflow — **default** | Architects, review boards, engineering leads | Azure services with official icons, swimlanes for platform boundaries, frequencies + formats on every edge, pipeline/container/table names in sublabels. One page. This is the LOS-style diagram. |
| **L3** | Pipeline detail | Data engineers building it | Inside one ADF pipeline: trigger, activities (Copy, Stored Proc, Lookup, ForEach), datasets, linked services, error/retry paths (`kind: "control"` edges for failure notifications). Group activities with `group: "ADF pipeline: pl_x"`. |
| **L3-WH** | Warehouse ELT detail | Data engineers, DBAs | Inside the SQL warehouse: source extracts → **stage tables** (`db.stage-table`) → **stored procedures** (`db.stored-proc`) → **star schema** (`db.fact-table` center of its column, `db.dim-table` stacked around it, grouped as `group: "Star schema"`). Use schema-qualified names in sublabels (`stg.loans`, `usp_load_dim_customer`, `dw.fact_loan`). |
| **FS** | Current → Future state | Migration/modernization decisions | Two pages in ONE file: page "Current State", page "Future State". Keep node ids and overall shape identical where unchanged; mark deltas with `highlight`: `new` (green), `changed` (amber), `removed` (red, on the current page for retiring parts). Legend renders automatically. |
| **QP** | Quick pipeline sketch | Internal requests, tickets | Minimal L2: single row source → mover → target (+ frequency label). No lanes, no legend (`legend: false`). Fast turnaround over polish. |

## Choosing quickly

- "Need a diagram for the architecture review / new project" → **L2**
- "We're replacing the legacy X process" → **FS** (and often an L2 of the future state alone for the review)
- "How does the warehouse load work?" / anything about stage tables, stored procs, facts/dims → **L3-WH**
- "Team asked how this one pipeline works" → **L3**
- "Just need something for this small request" → **QP**
- "Deck for leadership" → **L1** (offer an L2 as backup slide)

## Layer terminology bridge

Projects may speak Kimball or medallion; the team's staged ELT maps cleanly:

- stage tables (`stg.*`) ≈ **bronze/silver** (raw landed + cleansed)
- star schema facts/dims ≈ **gold** (business-ready)
- an ODS sits between: operational copy, not yet dimensional

Use whatever vocabulary the project uses — put it in lane/zone labels and sublabels — but keep
the visual grammar (shapes, colors, flow direction) identical across projects.
