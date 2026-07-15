import { z } from "zod";

/**
 * Semantic diagram spec. The model describes WHAT the diagram contains;
 * the server decides WHERE everything goes (deterministic layout).
 */

export const HighlightSchema = z
  .enum(["new", "changed", "removed"])
  .describe(
    "Migration highlighting: 'new' = green border (added in future state), " +
      "'changed' = amber border, 'removed' = red dashed border (retired component)"
  );

export const NodeSchema = z.object({
  id: z
    .string()
    .regex(/^[A-Za-z0-9_-]+$/, "id must be alphanumeric/_/- only")
    .describe("Unique node id within the page, e.g. 'adf' or 's3-vendor'"),
  label: z.string().describe("Display name, e.g. 'Azure Data Factory'"),
  icon: z
    .string()
    .optional()
    .describe(
      "Icon key from list_icons, e.g. 'azure.data-factory'. " +
        "Omit for a plain labeled box. Unknown keys fall back to a labeled box."
    ),
  sublabel: z
    .string()
    .optional()
    .describe("Small gray second line, e.g. 'every 15 min trigger' or 'dbo.stg_loans'"),
  lane: z
    .string()
    .optional()
    .describe("Lane id this node belongs to (see lanes)"),
  group: z
    .string()
    .optional()
    .describe(
      "Free-text group name; nodes sharing a group get a dashed box drawn around them, " +
        "e.g. 'Star schema' or 'ADF pipeline: pl_load_ods'"
    ),
  highlight: HighlightSchema.optional(),
});

export const EdgeKindSchema = z
  .enum(["data", "control", "bulk"])
  .describe("data = solid arrow (default), control = dashed (triggers/orchestration), bulk = thick");

export const EdgeSchema = z.object({
  from: z.string().describe("Source node id"),
  to: z.string().describe("Target node id"),
  label: z
    .string()
    .optional()
    .describe("State frequency + format when known, e.g. 'CSV · every 15 min'"),
  kind: EdgeKindSchema.optional(),
  back: z
    .boolean()
    .optional()
    .describe(
      "Mark as a return/back edge (e.g. the response leg of a round-trip): excluded from " +
        "left-to-right ranking and routed as a sweep back to the target. Cycles are auto-broken " +
        "when not set, but marking the semantic return edge gives better layouts."
    ),
});

export const LaneColorSchema = z
  .enum(["azure", "aws", "onprem", "vendor", "fabric", "neutral"])
  .describe("Tint preset: azure=blue, aws=orange, onprem=gray, vendor=purple, fabric=teal, neutral=white");

export const LaneSchema = z.object({
  id: z.string().regex(/^[A-Za-z0-9_-]+$/).describe("Lane id referenced by nodes"),
  label: z.string().describe("Lane title, e.g. 'AWS (Vendor)' or 'Azure — Data Platform'"),
  color: LaneColorSchema.optional(),
});

export const PageSchema = z.object({
  name: z.string().describe("Page tab name, e.g. 'Current State' or 'Solution Dataflow'"),
  title: z
    .string()
    .optional()
    .describe("Title block heading rendered on the canvas; defaults to page name"),
  subtitle: z
    .string()
    .optional()
    .describe("Small line under the title, e.g. 'LOS Project · Draft · 2026-07-14'"),
  nodes: z.array(NodeSchema).min(1),
  edges: z.array(EdgeSchema).default([]),
  lanes: z
    .array(LaneSchema)
    .optional()
    .describe("Horizontal swimlane bands, top to bottom in declared order"),
  legend: z
    .boolean()
    .optional()
    .describe("Draw a line-style legend (defaults to true when multiple edge kinds are used)"),
});

export const DiagramSpecSchema = z.object({
  pages: z.array(PageSchema).min(1).describe("One page per diagram; use 2 pages for current/future state"),
});

export type Highlight = z.infer<typeof HighlightSchema>;
export type NodeSpec = z.infer<typeof NodeSchema>;
export type EdgeSpec = z.infer<typeof EdgeSchema>;
export type LaneSpec = z.infer<typeof LaneSchema>;
export type PageSpec = z.infer<typeof PageSchema>;
export type DiagramSpec = z.infer<typeof DiagramSpecSchema>;

/** Validates cross-references; returns human-readable problems (empty = ok). */
export function validateSpec(spec: DiagramSpec): string[] {
  const problems: string[] = [];
  spec.pages.forEach((page, pi) => {
    const where = `page ${pi + 1} ("${page.name}")`;
    const ids = new Set<string>();
    for (const n of page.nodes) {
      if (ids.has(n.id)) problems.push(`${where}: duplicate node id "${n.id}"`);
      ids.add(n.id);
    }
    const laneIds = new Set((page.lanes ?? []).map((l) => l.id));
    for (const n of page.nodes) {
      if (n.lane && !laneIds.has(n.lane))
        problems.push(`${where}: node "${n.id}" references unknown lane "${n.lane}"`);
    }
    page.edges.forEach((e) => {
      if (!ids.has(e.from)) problems.push(`${where}: edge references unknown node "${e.from}"`);
      if (!ids.has(e.to)) problems.push(`${where}: edge references unknown node "${e.to}"`);
      if (e.from === e.to) problems.push(`${where}: self-loop on "${e.from}" is not supported`);
    });
  });
  return problems;
}
