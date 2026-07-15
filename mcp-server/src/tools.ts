import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import {
  DiagramSpec,
  DiagramSpecSchema,
  EdgeKindSchema,
  EdgeSchema,
  HighlightSchema,
  LaneSchema,
  NodeSchema,
  PageSpec,
} from "./spec.js";
import { generateDiagramFile, loadSidecarSpec, specSidecarPath } from "./generate.js";
import { readDrawioFile } from "./reader.js";
import { searchIcons } from "./icons.js";
import { exportPng } from "./export.js";

const PageSelector = z
  .union([z.string(), z.number()])
  .optional()
  .describe("Page name or 1-based index; defaults to the first page");

const OperationSchema = z.discriminatedUnion("op", [
  z.object({ op: z.literal("add_node"), page: PageSelector, node: NodeSchema }),
  z.object({
    op: z.literal("update_node"),
    page: PageSelector,
    id: z.string(),
    set: z.object({
      label: z.string().optional(),
      sublabel: z.string().nullable().optional(),
      icon: z.string().nullable().optional(),
      lane: z.string().nullable().optional(),
      group: z.string().nullable().optional(),
      highlight: HighlightSchema.nullable().optional(),
    }),
  }),
  z.object({ op: z.literal("remove_node"), page: PageSelector, id: z.string() }),
  z.object({ op: z.literal("add_edge"), page: PageSelector, edge: EdgeSchema }),
  z.object({
    op: z.literal("update_edge"),
    page: PageSelector,
    from: z.string(),
    to: z.string(),
    set: z.object({
      label: z.string().nullable().optional(),
      kind: EdgeKindSchema.optional(),
      back: z.boolean().nullable().optional(),
    }),
  }),
  z.object({ op: z.literal("remove_edge"), page: PageSelector, from: z.string(), to: z.string() }),
  z.object({ op: z.literal("add_lane"), page: PageSelector, lane: LaneSchema }),
]);
type Operation = z.infer<typeof OperationSchema>;

function resolvePage(spec: DiagramSpec, sel: string | number | undefined): PageSpec {
  if (sel === undefined) return spec.pages[0];
  if (typeof sel === "number") {
    const p = spec.pages[sel - 1];
    if (!p) throw new Error(`No page ${sel} (file has ${spec.pages.length} page(s))`);
    return p;
  }
  const p = spec.pages.find((pg) => pg.name === sel);
  if (!p) throw new Error(`No page named "${sel}" (pages: ${spec.pages.map((x) => x.name).join(", ")})`);
  return p;
}

function applyOperation(spec: DiagramSpec, o: Operation): string {
  const page = resolvePage(spec, o.page);
  switch (o.op) {
    case "add_node":
      if (page.nodes.some((n) => n.id === o.node.id)) throw new Error(`Node "${o.node.id}" already exists`);
      page.nodes.push(o.node);
      return `added node "${o.node.id}"`;
    case "update_node": {
      const n = page.nodes.find((x) => x.id === o.id);
      if (!n) throw new Error(`Node "${o.id}" not found on page "${page.name}"`);
      for (const [k, v] of Object.entries(o.set)) {
        if (v === null) delete (n as Record<string, unknown>)[k];
        else if (v !== undefined) (n as Record<string, unknown>)[k] = v;
      }
      return `updated node "${o.id}"`;
    }
    case "remove_node": {
      const before = page.nodes.length;
      page.nodes = page.nodes.filter((n) => n.id !== o.id);
      if (page.nodes.length === before) throw new Error(`Node "${o.id}" not found on page "${page.name}"`);
      page.edges = page.edges.filter((e) => e.from !== o.id && e.to !== o.id);
      return `removed node "${o.id}" and its edges`;
    }
    case "add_edge":
      page.edges.push(o.edge);
      return `added edge ${o.edge.from} -> ${o.edge.to}`;
    case "update_edge": {
      const e = page.edges.find((x) => x.from === o.from && x.to === o.to);
      if (!e) throw new Error(`Edge ${o.from} -> ${o.to} not found on page "${page.name}"`);
      if (o.set.label === null) delete e.label;
      else if (o.set.label !== undefined) e.label = o.set.label;
      if (o.set.kind !== undefined) e.kind = o.set.kind;
      if (o.set.back === null) delete e.back;
      else if (o.set.back !== undefined) e.back = o.set.back;
      return `updated edge ${o.from} -> ${o.to}`;
    }
    case "remove_edge": {
      const before = page.edges.length;
      page.edges = page.edges.filter((e) => !(e.from === o.from && e.to === o.to));
      if (page.edges.length === before) throw new Error(`Edge ${o.from} -> ${o.to} not found on page "${page.name}"`);
      return `removed edge ${o.from} -> ${o.to}`;
    }
    case "add_lane":
      page.lanes = page.lanes ?? [];
      if (page.lanes.some((l) => l.id === o.lane.id)) throw new Error(`Lane "${o.lane.id}" already exists`);
      page.lanes.push(o.lane);
      return `added lane "${o.lane.id}"`;
  }
}

function ok(text: string) {
  return { content: [{ type: "text" as const, text }] };
}

function fail(text: string) {
  return { content: [{ type: "text" as const, text }], isError: true };
}

export function registerTools(server: McpServer): void {
  server.registerTool(
    "create_diagram",
    {
      title: "Create draw.io diagram",
      description:
        "Generate an editable .drawio file from a semantic diagram spec. Layout (left-to-right dataflow " +
        "columns, swimlane bands, orthogonal edges, title block, legend) is computed automatically — " +
        "never provide coordinates. Use 2 pages for current-state / future-state diagrams. " +
        "Icon keys come from list_icons. Also writes a <file>.spec.json sidecar used by update_diagram.",
      inputSchema: {
        path: z
          .string()
          .describe("Output file path ending in .drawio (relative paths resolve against the server cwd)"),
        spec: DiagramSpecSchema,
      },
    },
    async ({ path: filePath, spec }) => {
      try {
        const result = generateDiagramFile(spec, filePath);
        const warn = result.warnings.length ? `\nWarnings:\n- ${result.warnings.join("\n- ")}` : "";
        return ok(result.summary + warn);
      } catch (err) {
        return fail(String(err instanceof Error ? err.message : err));
      }
    }
  );

  server.registerTool(
    "update_diagram",
    {
      title: "Update a generated diagram",
      description:
        "Apply add/update/remove operations to a diagram previously created with create_diagram, then " +
        "re-run layout and rewrite the file. Requires the <file>.spec.json sidecar. NOTE: manual edits " +
        "made in the draw.io app are not preserved — regenerate from spec, then let the user re-polish.",
      inputSchema: {
        path: z.string().describe("Path to the .drawio file"),
        operations: z.array(OperationSchema).min(1),
      },
    },
    async ({ path: filePath, operations }) => {
      try {
        const spec = loadSidecarSpec(filePath);
        if (!spec) {
          return fail(
            `No spec sidecar found at ${specSidecarPath(filePath)}. update_diagram only works on files ` +
              `generated by create_diagram. For other files, use read_diagram to inspect, then recreate.`
          );
        }
        const applied = operations.map((o) => applyOperation(spec, o as Operation));
        const result = generateDiagramFile(spec, filePath);
        const warn = result.warnings.length ? `\nWarnings:\n- ${result.warnings.join("\n- ")}` : "";
        return ok(`Applied:\n- ${applied.join("\n- ")}\n\n${result.summary}${warn}`);
      } catch (err) {
        return fail(String(err instanceof Error ? err.message : err));
      }
    }
  );

  server.registerTool(
    "read_diagram",
    {
      title: "Read a draw.io file",
      description:
        "Parse any .drawio file (including compressed ones saved by the draw.io app) and return its pages, " +
        "nodes, and edges as JSON. Use to describe or extend an existing diagram.",
      inputSchema: { path: z.string().describe("Path to the .drawio file") },
    },
    async ({ path: filePath }) => {
      try {
        const pages = readDrawioFile(filePath);
        return ok(JSON.stringify(pages, null, 2));
      } catch (err) {
        return fail(String(err instanceof Error ? err.message : err));
      }
    }
  );

  server.registerTool(
    "export_png",
    {
      title: "Export diagram pages to PNG",
      description:
        "Render a .drawio file to PNG via the draw.io desktop CLI — one PNG per page (multi-page " +
        "files are split automatically; PNGs are written next to the .drawio file). Use after " +
        "create_diagram/update_diagram to visually review the result (read the PNG) and fix layout " +
        "issues before handing the diagram off.",
      inputSchema: { path: z.string().describe("Path to the .drawio file") },
    },
    async ({ path: filePath }) => {
      try {
        const files = exportPng(filePath);
        return ok(`Exported ${files.length} PNG(s):\n${files.join("\n")}`);
      } catch (err) {
        return fail(String(err instanceof Error ? err.message : err));
      }
    }
  );

  server.registerTool(
    "list_icons",
    {
      title: "List available icon keys",
      description:
        "List the icon catalog (Azure, Fabric, AWS, generic sources/consumers, warehouse table shapes). " +
        "Optionally filter by keyword, e.g. 'sql', 'lake', 'fact', 'trigger'. Always use keys from this " +
        "catalog in node specs.",
      inputSchema: {
        query: z.string().optional().describe("Keyword filter (matches key, title, and keywords)"),
      },
    },
    async ({ query }) => {
      const icons = searchIcons(query);
      if (!icons.length) return ok(`No icons match "${query}". Call without a query to see all.`);
      const lines = icons.map((i) => `${i.key.padEnd(26)} ${i.title.padEnd(34)} [${i.keywords.join(", ")}]`);
      return ok(`${icons.length} icon(s):\n${lines.join("\n")}`);
    }
  );
}
