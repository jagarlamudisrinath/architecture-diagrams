/**
 * Demo: generates the LOS project L2 solution dataflow into ../output/.
 * Run with: npm run demo
 */
import { DiagramSpec } from "./spec.js";
import { generateDiagramFile } from "./generate.js";

const losSpec: DiagramSpec = {
  pages: [
    {
      name: "Solution Dataflow",
      title: "LOS — Loan Origination Data Pipeline",
      subtitle: "L2 Solution Dataflow · Draft · Solution Architecture",
      lanes: [
        { id: "vendor", label: "AWS — Vendor", color: "aws" },
        { id: "azure", label: "Azure — Data Platform", color: "azure" },
        { id: "consume", label: "Consumption", color: "fabric" },
      ],
      nodes: [
        { id: "s3", label: "Vendor S3 Bucket", icon: "aws.s3", sublabel: "loan files · CSV", lane: "vendor" },
        { id: "kv", label: "Key Vault", icon: "azure.key-vault", sublabel: "S3 credentials", lane: "azure" },
        { id: "adf-copy", label: "ADF Copy Pipeline", icon: "azure.data-factory", sublabel: "pl_copy_los_files · 15 min tumbling window", lane: "azure" },
        { id: "adls", label: "ADLS Gen2", icon: "azure.adls", sublabel: "raw zone · /los/landing", lane: "azure" },
        { id: "adf-load", label: "ADF Load Pipeline", icon: "azure.data-factory", sublabel: "pl_load_ods · stored proc activity", lane: "azure" },
        { id: "sqldb", label: "Azure SQL DB (ODS)", icon: "azure.sql-database", sublabel: "stage → dbo.loan_*", lane: "azure" },
        { id: "fabric", label: "Microsoft Fabric", icon: "fabric.fabric", sublabel: "semantic model", lane: "consume" },
        { id: "pbi", label: "Power BI Reports", icon: "azure.power-bi", lane: "consume" },
        { id: "users", label: "Business Users", icon: "generic.users", lane: "consume" },
      ],
      edges: [
        { from: "s3", to: "adf-copy", label: "CSV · every 15 min" },
        { from: "kv", to: "adf-copy", label: "get secret", kind: "control" },
        { from: "adf-copy", to: "adls", label: "raw files" },
        { from: "adls", to: "adf-load", label: "new files trigger" },
        { from: "adf-load", to: "sqldb", label: "upsert · ODS" },
        { from: "sqldb", to: "fabric", label: "import · daily refresh" },
        { from: "fabric", to: "pbi" },
        { from: "pbi", to: "users" },
      ],
    },
  ],
};

const result = generateDiagramFile(losSpec, "../output/los-dataflow.drawio");
console.log(result.summary);
if (result.warnings.length) console.log("Warnings:", result.warnings.join("; "));
