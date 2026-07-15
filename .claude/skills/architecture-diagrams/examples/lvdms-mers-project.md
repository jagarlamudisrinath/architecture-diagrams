# Worked Example: LVDMS ↔ MERS Round-Trip Integration (L2 Solution Dataflow)

## The request (as the user phrased it)
> "We have a process to get the data from LVDMS. The input will be scheduled or using a list of
> MIN Numbers provided as an adhoc request. We get the data and send it to MERS via SFTP. We
> wait until the MERS batch process completes and delivers a file, and we load the file back
> into the LVDMS schema."

## Classification
Point-to-point batch **round-trip** integration (DB → SFTP → vendor batch → SFTP → same DB)
→ **L2 Solution dataflow**. No lake zones involved, so the zone-names question was skipped.

## Requirements gathered
| Question | Answer |
|---|---|
| Orchestration | Azure Data Factory (schedule trigger + adhoc runs) |
| LVDMS host | Azure SQL DB / SQL MI |
| MERS completion detection | Poll the MERS SFTP folder until the response file appears |
| Adhoc MIN-number input | CSV/Excel file drop into a blob container |
| Scheduled cadence | Monthly |
| File format | Pipe-delimited `.txt` |

## The spec passed to `create_diagram`
```json
{
  "path": "output/lvdms-mers-dataflow.drawio",
  "spec": {
    "pages": [
      {
        "name": "Solution Dataflow",
        "title": "LVDMS ↔ MERS — Batch Round-Trip Integration",
        "subtitle": "L2 Solution Dataflow · Draft · 2026-07-14",
        "lanes": [
          { "id": "mers", "label": "MERS — External", "color": "vendor" },
          { "id": "azure", "label": "Azure — Data Platform", "color": "azure" }
        ],
        "nodes": [
          { "id": "sftp-in", "label": "MERS SFTP — Inbound", "icon": "generic.sftp", "sublabel": "request drop folder", "lane": "mers" },
          { "id": "mers-batch", "label": "MERS Batch Process", "icon": "generic.process", "sublabel": "vendor-run · completes off-schedule", "lane": "mers" },
          { "id": "sftp-out", "label": "MERS SFTP — Outbound", "icon": "generic.sftp", "sublabel": "response pickup folder", "lane": "mers" },
          { "id": "sched", "label": "Monthly Schedule", "icon": "generic.scheduler", "sublabel": "ADF schedule trigger · monthly", "lane": "azure" },
          { "id": "adhoc-file", "label": "Adhoc MIN List", "icon": "generic.file", "sublabel": "CSV/Excel file drop · blob container", "lane": "azure" },
          { "id": "lvdms", "label": "LVDMS — Azure SQL", "icon": "azure.sql-database", "sublabel": "LVDMS schema · source & target", "lane": "azure" },
          { "id": "kv", "label": "Key Vault", "icon": "azure.key-vault", "sublabel": "SFTP credentials", "lane": "azure" },
          { "id": "adf-extract", "label": "ADF Extract Pipeline", "icon": "azure.data-factory", "sublabel": "pl_extract_mers · monthly + adhoc event trigger", "lane": "azure" },
          { "id": "adf-load", "label": "ADF Response Load Pipeline", "icon": "azure.data-factory", "sublabel": "pl_load_mers_response · Until loop polls SFTP", "lane": "azure" }
        ],
        "edges": [
          { "from": "sched", "to": "adf-extract", "label": "monthly run", "kind": "control" },
          { "from": "adhoc-file", "to": "adf-extract", "label": "MIN list · adhoc, on file arrival" },
          { "from": "lvdms", "to": "adf-extract", "label": "extract by MIN numbers" },
          { "from": "kv", "to": "adf-extract", "label": "SFTP credentials", "kind": "control" },
          { "from": "kv", "to": "adf-load", "label": "SFTP credentials", "kind": "control" },
          { "from": "adf-extract", "to": "sftp-in", "label": "pipe-delimited txt · SFTP push" },
          { "from": "sftp-in", "to": "mers-batch", "label": "MERS batch intake" },
          { "from": "mers-batch", "to": "sftp-out", "label": "response file · on batch completion" },
          { "from": "adf-load", "to": "sftp-out", "label": "poll until file present", "kind": "control", "back": true },
          { "from": "sftp-out", "to": "adf-load", "label": "pipe-delimited txt · response" },
          { "from": "adf-load", "to": "lvdms", "label": "load response · stage → LVDMS schema", "back": true }
        ]
      }
    ]
  }
}
```

## Why it's shaped this way
- **Round trip through one DB node**: LVDMS appears once (`source & target` in the sublabel)
  with an outbound edge to the extract pipeline and an inbound edge from the load pipeline.
  Duplicating the DB node would hide that it's the same schema.
- **`back: true` on the return legs**: `adf-load → lvdms` (the load-back) and
  `adf-load → sftp-out` (the poll signal) are marked `back` so the cycle doesn't scramble the
  columns — LVDMS stays at the far left, the forward story reads left→right, and the load-back
  sweeps under the Azure lane. This is THE pattern for any round-trip integration.
- **Two SFTP nodes, not one**: splitting the MERS SFTP into inbound/outbound folders keeps the
  flow reading left → right through the vendor lane (in → batch → out) instead of edges
  doubling back into a single node.
- **Waiting modeled as a control edge**: `adf-load → sftp-out · "poll until file present"` is
  dashed control; the actual file coming back is the solid data edge in the other direction.
  This is the reusable pattern for any "wait for vendor batch" step.
- **Two trigger paths into one pipeline**: the monthly schedule is a control edge; the adhoc
  MIN-list file is a *data* edge (the file's contents parameterize the extract) that also
  implies the event trigger — stated in the pipeline's sublabel.
- **MERS lane as vendor trust boundary** even though MERS isn't a cloud: lanes are boundaries,
  not platforms.
- **Visual QA loop caught real issues**: the first render scrambled columns (unbroken cycle)
  and piled labels; `back: true` + engine fixes (sweep-back routing, label sampling) resolved
  it over 4 export→review→fix iterations. Preview: `output/lvdms-mers-dataflow.png`.
