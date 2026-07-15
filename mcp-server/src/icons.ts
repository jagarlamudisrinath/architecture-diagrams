/**
 * Curated icon catalog. Every style string renders with draw.io built-ins
 * (azure2 / aws4 shape libraries) or embedded data-URI SVGs — no plugins needed.
 * Paths verified against jgraph/drawio src/main/webapp/img/lib/azure2.
 */

export interface IconDef {
  key: string;
  title: string;
  style: string;
  width: number;
  height: number;
  keywords: string[];
}

const AZURE_IMG =
  "image;html=1;aspect=fixed;labelBackgroundColor=none;verticalLabelPosition=bottom;verticalAlign=top;align=center;fontSize=12;";

function azure(path: string): string {
  return `${AZURE_IMG}image=img/lib/azure2/${path};`;
}

function aws4(resIcon: string, fill: string, gradient: string): string {
  return (
    "sketch=0;outlineConnect=0;fontColor=#232F3E;" +
    `gradientColor=${gradient};gradientDirection=north;fillColor=${fill};strokeColor=#ffffff;` +
    "dashed=0;verticalLabelPosition=bottom;verticalAlign=top;align=center;html=1;fontSize=12;" +
    `fontStyle=0;aspect=fixed;shape=mxgraph.aws4.resourceIcon;resIcon=mxgraph.aws4.${resIcon};`
  );
}

function dataUriSvg(svg: string): string {
  return `data:image/svg+xml,${Buffer.from(svg).toString("base64")}`;
}

// Microsoft Fabric has no built-in draw.io icon yet — approximation of the
// official green "F" strip mark, embedded so it renders anywhere.
const FABRIC_SVG = dataUriSvg(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1">` +
    `<stop offset="0" stop-color="#2AA7A0"/><stop offset="1" stop-color="#0E7568"/></linearGradient></defs>` +
    `<path d="M26 4h30a4 4 0 0 1 4 4v8a4 4 0 0 1-4 4H30a4 4 0 0 0-4 4v32a4 4 0 0 1-4 4h-8a4 4 0 0 1-4-4V20A16 16 0 0 1 26 4Z" fill="url(#g)"/>` +
    `<rect x="30" y="26" width="22" height="14" rx="4" fill="#3FBFA8"/>` +
    `</svg>`
);

const ONELAKE_SVG = dataUriSvg(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
    `<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1">` +
    `<stop offset="0" stop-color="#50E6FF"/><stop offset="1" stop-color="#0078D4"/></linearGradient></defs>` +
    `<path d="M32 4C22 20 10 30 10 42a22 22 0 0 0 44 0C54 30 42 20 32 4Z" fill="url(#g)"/>` +
    `<ellipse cx="32" cy="44" rx="13" ry="6" fill="#ffffff" opacity="0.55"/>` +
    `</svg>`
);

function box(fill: string, stroke: string, extra = ""): string {
  return `rounded=1;whiteSpace=wrap;html=1;arcSize=10;fillColor=${fill};strokeColor=${stroke};${extra}`;
}

export const ICONS: IconDef[] = [
  // ---- Azure core data stack ----
  { key: "azure.data-factory", title: "Azure Data Factory", style: azure("databases/Data_Factory.svg"), width: 64, height: 64, keywords: ["adf", "orchestrator", "pipeline", "etl", "integration runtime"] },
  { key: "azure.adls", title: "ADLS Gen2 (Data Lake Storage)", style: azure("storage/Data_Lake_Storage_Gen1.svg"), width: 64, height: 60, keywords: ["data lake", "adls gen2", "lake", "storage", "raw", "curated"] },
  { key: "azure.storage-account", title: "Storage Account (Blob)", style: azure("storage/Storage_Accounts.svg"), width: 64, height: 52, keywords: ["blob", "container", "landing"] },
  { key: "azure.sql-database", title: "Azure SQL Database", style: azure("databases/SQL_Database.svg"), width: 48, height: 64, keywords: ["sql", "ods", "database", "azure sql db"] },
  { key: "azure.sql-dw", title: "SQL Data Warehouse", style: azure("databases/SQL_Data_Warehouses.svg"), width: 64, height: 64, keywords: ["warehouse", "dw", "dedicated sql pool", "star schema"] },
  { key: "azure.sql-mi", title: "SQL Managed Instance", style: azure("databases/SQL_Managed_Instance.svg"), width: 48, height: 64, keywords: ["managed instance", "sqlmi"] },
  { key: "azure.synapse", title: "Azure Synapse Analytics", style: azure("analytics/Azure_Synapse_Analytics.svg"), width: 64, height: 64, keywords: ["synapse", "spark", "dedicated pool", "serverless"] },
  { key: "azure.databricks", title: "Azure Databricks", style: azure("analytics/Azure_Databricks.svg"), width: 60, height: 64, keywords: ["databricks", "spark", "notebook", "delta"] },
  { key: "azure.power-bi", title: "Power BI", style: azure("analytics/Power_BI_Embedded.svg"), width: 64, height: 64, keywords: ["powerbi", "bi", "report", "dashboard", "semantic model"] },
  { key: "azure.analysis-services", title: "Analysis Services", style: azure("analytics/Analysis_Services.svg"), width: 64, height: 64, keywords: ["ssas", "tabular", "cube", "semantic"] },

  // ---- Azure messaging / integration ----
  { key: "azure.event-hubs", title: "Event Hubs", style: azure("analytics/Event_Hubs.svg"), width: 64, height: 64, keywords: ["streaming", "kafka", "events"] },
  { key: "azure.event-grid", title: "Event Grid", style: azure("integration/Event_Grid_Topics.svg"), width: 64, height: 64, keywords: ["event", "blob created", "trigger"] },
  { key: "azure.stream-analytics", title: "Stream Analytics", style: azure("analytics/Stream_Analytics_Jobs.svg"), width: 64, height: 64, keywords: ["streaming", "asa", "real-time"] },
  { key: "azure.logic-apps", title: "Logic Apps", style: azure("integration/Logic_Apps.svg"), width: 64, height: 52, keywords: ["workflow", "automation", "notification", "email"] },
  { key: "azure.service-bus", title: "Service Bus", style: azure("integration/Service_Bus.svg"), width: 64, height: 52, keywords: ["queue", "topic", "message"] },
  { key: "azure.api-management", title: "API Management", style: azure("integration/API_Management_Services.svg"), width: 64, height: 56, keywords: ["apim", "gateway", "rest"] },
  { key: "azure.functions", title: "Azure Functions", style: azure("compute/Function_Apps.svg"), width: 64, height: 56, keywords: ["function", "serverless", "compute"] },

  // ---- Azure platform / governance ----
  { key: "azure.key-vault", title: "Key Vault", style: azure("security/Key_Vaults.svg"), width: 64, height: 56, keywords: ["secret", "certificate", "key", "credential"] },
  { key: "azure.purview", title: "Microsoft Purview", style: azure("databases/Azure_Purview_Accounts.svg"), width: 64, height: 64, keywords: ["catalog", "governance", "lineage"] },
  { key: "azure.entra-id", title: "Entra ID (Azure AD)", style: azure("identity/Azure_Active_Directory.svg"), width: 64, height: 56, keywords: ["aad", "identity", "authentication", "rbac"] },
  { key: "azure.managed-identity", title: "Managed Identity", style: azure("identity/Managed_Identities.svg"), width: 64, height: 56, keywords: ["msi", "service principal", "identity"] },
  { key: "azure.app-insights", title: "Application Insights", style: azure("devops/Application_Insights.svg"), width: 64, height: 64, keywords: ["monitoring", "telemetry", "alerts", "logs"] },
  { key: "azure.devops", title: "Azure DevOps", style: azure("devops/Azure_DevOps.svg"), width: 64, height: 60, keywords: ["cicd", "repos", "pipelines", "deployment"] },
  { key: "azure.cosmos-db", title: "Cosmos DB", style: azure("databases/Azure_Cosmos_DB.svg"), width: 64, height: 64, keywords: ["nosql", "document"] },
  { key: "azure.vm", title: "Virtual Machine", style: azure("compute/Virtual_Machine.svg"), width: 64, height: 58, keywords: ["vm", "iaas", "self-hosted integration runtime", "shir"] },
  { key: "azure.app-service", title: "App Service", style: azure("compute/App_Services.svg"), width: 64, height: 58, keywords: ["app service", "web app", "api", "application", "webapp"] },

  // ---- Microsoft Fabric ----
  { key: "fabric.fabric", title: "Microsoft Fabric", style: `${AZURE_IMG}image=${FABRIC_SVG};`, width: 60, height: 60, keywords: ["fabric", "capacity", "workspace"] },
  { key: "fabric.onelake", title: "OneLake", style: `${AZURE_IMG}image=${ONELAKE_SVG};`, width: 56, height: 60, keywords: ["onelake", "lakehouse", "shortcut", "fabric storage"] },

  // ---- AWS (vendor-side sources) ----
  { key: "aws.s3", title: "Amazon S3", style: aws4("s3", "#277116", "#60A337"), width: 64, height: 64, keywords: ["s3", "bucket", "vendor", "source files"] },
  { key: "aws.lambda", title: "AWS Lambda", style: aws4("lambda", "#D05C17", "#F78E04"), width: 64, height: 64, keywords: ["lambda", "vendor function"] },

  // ---- Generic / on-prem sources & consumers ----
  { key: "generic.on-prem-sql", title: "SQL Server (on-prem)", style: azure("databases/SQL_Server.svg"), width: 52, height: 64, keywords: ["on-prem", "legacy", "sql server", "source system"] },
  { key: "generic.oracle", title: "Oracle Database", style: azure("databases/Oracle_Database.svg"), width: 52, height: 64, keywords: ["oracle", "legacy", "source"] },
  { key: "generic.sftp", title: "SFTP / FTP Server", style: azure("general/FTP.svg"), width: 64, height: 60, keywords: ["sftp", "ftp", "file drop", "vendor files"] },
  { key: "generic.file", title: "Flat File(s)", style: "shape=note;whiteSpace=wrap;html=1;backgroundOutline=1;darkOpacity=0.05;fillColor=#FFF2CC;strokeColor=#D6B656;size=14;", width: 70, height: 66, keywords: ["csv", "flat file", "extract", "excel", "parquet"] },
  { key: "generic.api", title: "External API", style: box("#E1D5E7", "#9673A6"), width: 110, height: 50, keywords: ["rest", "api", "saas", "http source"] },
  { key: "generic.users", title: "Business Users", style: azure("identity/Users.svg"), width: 64, height: 46, keywords: ["consumer", "analyst", "stakeholder", "audience"] },
  { key: "generic.browser", title: "Web App / Portal", style: azure("general/Browser.svg"), width: 64, height: 52, keywords: ["portal", "web", "app"] },
  { key: "generic.scheduler", title: "Scheduler / Trigger", style: azure("general/Scheduler.svg"), width: 64, height: 60, keywords: ["schedule", "cron", "tumbling window", "trigger"] },
  { key: "generic.database", title: "Generic Database", style: "shape=cylinder3;whiteSpace=wrap;html=1;boundedLbl=1;backgroundOutline=1;size=15;fillColor=#DAE8FC;strokeColor=#6C8EBF;", width: 70, height: 70, keywords: ["database", "db", "generic"] },
  { key: "generic.process", title: "Process Step", style: box("#FFFFFF", "#666666"), width: 120, height: 50, keywords: ["step", "manual", "process", "activity"] },

  // ---- Warehouse ELT detail (L3-WH diagrams) ----
  { key: "db.stage-table", title: "Stage Table", style: box("#F5F5F5", "#999999", "dashed=0;"), width: 130, height: 44, keywords: ["staging", "stg", "landing table", "elt"] },
  { key: "db.fact-table", title: "Fact Table", style: box("#FFE6CC", "#D79B00", "fontStyle=1;"), width: 130, height: 48, keywords: ["fact", "star schema", "measures"] },
  { key: "db.dim-table", title: "Dimension Table", style: box("#DAE8FC", "#6C8EBF"), width: 130, height: 44, keywords: ["dimension", "dim", "scd", "star schema"] },
  { key: "db.table", title: "Table / View", style: box("#FFFFFF", "#6C8EBF"), width: 130, height: 44, keywords: ["table", "ods table", "view"] },
  { key: "db.stored-proc", title: "Stored Procedure", style: "shape=process;whiteSpace=wrap;html=1;backgroundOutline=1;fillColor=#D5E8D4;strokeColor=#82B366;size=0.1;", width: 150, height: 48, keywords: ["sp", "usp", "transform", "elt", "merge", "tsql"] },
];

const byKey = new Map(ICONS.map((i) => [i.key, i]));

export function getIcon(key: string): IconDef | undefined {
  return byKey.get(key);
}

export function searchIcons(query?: string): IconDef[] {
  if (!query) return ICONS;
  const q = query.toLowerCase();
  return ICONS.filter(
    (i) =>
      i.key.includes(q) ||
      i.title.toLowerCase().includes(q) ||
      i.keywords.some((k) => k.includes(q))
  );
}

/** Fallback rendering for nodes with no/unknown icon: a plain labeled box. */
export const FALLBACK_BOX: Pick<IconDef, "style" | "width" | "height"> = {
  style: box("#FFFFFF", "#444444"),
  width: 150,
  height: 56,
};
