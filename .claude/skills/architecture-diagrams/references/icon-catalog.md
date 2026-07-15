# Icon Catalog (drawio MCP server)

Valid `icon` keys for node specs. Same data as the `list_icons` tool — this file is for quick reference; the tool is authoritative.

## Azure

| Key | Renders as | Use for |
|---|---|---|
| `azure.data-factory` | Azure Data Factory | adf, orchestrator, pipeline, etl, integration runtime |
| `azure.adls` | ADLS Gen2 (Data Lake Storage) | data lake, adls gen2, lake, storage, raw, curated |
| `azure.storage-account` | Storage Account (Blob) | blob, container, landing |
| `azure.sql-database` | Azure SQL Database | sql, ods, database, azure sql db |
| `azure.sql-dw` | SQL Data Warehouse | warehouse, dw, dedicated sql pool, star schema |
| `azure.sql-mi` | SQL Managed Instance | managed instance, sqlmi |
| `azure.synapse` | Azure Synapse Analytics | synapse, spark, dedicated pool, serverless |
| `azure.databricks` | Azure Databricks | databricks, spark, notebook, delta |
| `azure.power-bi` | Power BI | powerbi, bi, report, dashboard, semantic model |
| `azure.analysis-services` | Analysis Services | ssas, tabular, cube, semantic |
| `azure.event-hubs` | Event Hubs | streaming, kafka, events |
| `azure.event-grid` | Event Grid | event, blob created, trigger |
| `azure.stream-analytics` | Stream Analytics | streaming, asa, real-time |
| `azure.logic-apps` | Logic Apps | workflow, automation, notification, email |
| `azure.service-bus` | Service Bus | queue, topic, message |
| `azure.api-management` | API Management | apim, gateway, rest |
| `azure.functions` | Azure Functions | function, serverless, compute |
| `azure.key-vault` | Key Vault | secret, certificate, key, credential |
| `azure.purview` | Microsoft Purview | catalog, governance, lineage |
| `azure.entra-id` | Entra ID (Azure AD) | aad, identity, authentication, rbac |
| `azure.managed-identity` | Managed Identity | msi, service principal, identity |
| `azure.app-insights` | Application Insights | monitoring, telemetry, alerts, logs |
| `azure.devops` | Azure DevOps | cicd, repos, pipelines, deployment |
| `azure.cosmos-db` | Cosmos DB | nosql, document |
| `azure.vm` | Virtual Machine | vm, iaas, self-hosted integration runtime, shir |
| `azure.app-service` | App Service | app service, web app, api, application, webapp |

## Microsoft Fabric

| Key | Renders as | Use for |
|---|---|---|
| `fabric.fabric` | Microsoft Fabric | fabric, capacity, workspace |
| `fabric.onelake` | OneLake | onelake, lakehouse, shortcut, fabric storage |

## AWS

| Key | Renders as | Use for |
|---|---|---|
| `aws.s3` | Amazon S3 | s3, bucket, vendor, source files |
| `aws.lambda` | AWS Lambda | lambda, vendor function |

## Generic / sources & consumers

| Key | Renders as | Use for |
|---|---|---|
| `generic.on-prem-sql` | SQL Server (on-prem) | on-prem, legacy, sql server, source system |
| `generic.oracle` | Oracle Database | oracle, legacy, source |
| `generic.sftp` | SFTP / FTP Server | sftp, ftp, file drop, vendor files |
| `generic.file` | Flat File(s) | csv, flat file, extract, excel, parquet |
| `generic.api` | External API | rest, api, saas, http source |
| `generic.users` | Business Users | consumer, analyst, stakeholder, audience |
| `generic.browser` | Web App / Portal | portal, web, app |
| `generic.scheduler` | Scheduler / Trigger | schedule, cron, tumbling window, trigger |
| `generic.database` | Generic Database | database, db, generic |
| `generic.process` | Process Step | step, manual, process, activity |

## Warehouse detail (L3-WH)

| Key | Renders as | Use for |
|---|---|---|
| `db.stage-table` | Stage Table | staging, stg, landing table, elt |
| `db.fact-table` | Fact Table | fact, star schema, measures |
| `db.dim-table` | Dimension Table | dimension, dim, scd, star schema |
| `db.table` | Table / View | table, ods table, view |
| `db.stored-proc` | Stored Procedure | sp, usp, transform, elt, merge, tsql |

Nodes with no `icon` (or an unknown key) render as a plain labeled box — fine for L1/QP diagrams.
