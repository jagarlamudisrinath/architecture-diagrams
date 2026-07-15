# Worked Example: LOS Project (L2 Solution Dataflow)

## The request (as the user phrased it)
> "We have a LOS project where we will get the files every 15 mins, they dump in an S3 bucket.
> We need to copy those files from their S3 bucket into our ADLS, then load that data into
> SQL DB as ODS, and finally BI will be sitting on Fabric."

## Classification
Project-level architecture for review → **L2 Solution dataflow**.

## Requirements gathered
| Question | Answer |
|---|---|
| Source | Vendor S3 bucket, CSV loan files, every 15 min |
| Ingestion | ADF copy pipeline, 15-min tumbling window trigger; S3 credentials in Key Vault |
| Lake zones (asked!) | This project: single `raw` zone, path `/los/landing` |
| Serving | Azure SQL DB as ODS (stage → dbo tables via stored proc activity) |
| BI | Fabric semantic model → Power BI reports, daily refresh |
| Boundaries | AWS (vendor) / Azure / Consumption |

## The spec passed to `create_diagram`
```json
{
  "path": "output/los-dataflow.drawio",
  "spec": {
    "pages": [
      {
        "name": "Solution Dataflow",
        "title": "LOS — Loan Origination Data Pipeline",
        "subtitle": "L2 Solution Dataflow · Draft · Solution Architecture",
        "lanes": [
          { "id": "vendor", "label": "AWS — Vendor", "color": "aws" },
          { "id": "azure", "label": "Azure — Data Platform", "color": "azure" },
          { "id": "consume", "label": "Consumption", "color": "fabric" }
        ],
        "nodes": [
          { "id": "s3", "label": "Vendor S3 Bucket", "icon": "aws.s3", "sublabel": "loan files · CSV", "lane": "vendor" },
          { "id": "kv", "label": "Key Vault", "icon": "azure.key-vault", "sublabel": "S3 credentials", "lane": "azure" },
          { "id": "adf-copy", "label": "ADF Copy Pipeline", "icon": "azure.data-factory", "sublabel": "pl_copy_los_files · 15 min tumbling window", "lane": "azure" },
          { "id": "adls", "label": "ADLS Gen2", "icon": "azure.adls", "sublabel": "raw zone · /los/landing", "lane": "azure" },
          { "id": "adf-load", "label": "ADF Load Pipeline", "icon": "azure.data-factory", "sublabel": "pl_load_ods · stored proc activity", "lane": "azure" },
          { "id": "sqldb", "label": "Azure SQL DB (ODS)", "icon": "azure.sql-database", "sublabel": "stage → dbo.loan_*", "lane": "azure" },
          { "id": "fabric", "label": "Microsoft Fabric", "icon": "fabric.fabric", "sublabel": "semantic model", "lane": "consume" },
          { "id": "pbi", "label": "Power BI Reports", "icon": "azure.power-bi", "lane": "consume" },
          { "id": "users", "label": "Business Users", "icon": "generic.users", "lane": "consume" }
        ],
        "edges": [
          { "from": "s3", "to": "adf-copy", "label": "CSV · every 15 min" },
          { "from": "kv", "to": "adf-copy", "label": "get secret", "kind": "control" },
          { "from": "adf-copy", "to": "adls", "label": "raw files" },
          { "from": "adls", "to": "adf-load", "label": "new files trigger" },
          { "from": "adf-load", "to": "sqldb", "label": "upsert · ODS" },
          { "from": "sqldb", "to": "fabric", "label": "import · daily refresh" },
          { "from": "fabric", "to": "pbi" },
          { "from": "pbi", "to": "users" }
        ]
      }
    ]
  }
}
```

## Why it's shaped this way
- Key Vault feeds the copy pipeline with a **dashed control edge** — it's not data flow.
- Zone name lives in the ADLS **sublabel**, not a lane — lanes stay boundaries.
- Every data edge carries format/frequency; the two unlabeled edges are obvious hand-offs.
- Legend appears automatically because two edge kinds are present.

## Template for new examples
Copy this file per project: request → classification → requirements table → final spec →
"why it's shaped this way" notes. That last section is what teaches future diagrams.
