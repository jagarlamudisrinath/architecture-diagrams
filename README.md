# Architecture Diagrams — drawio MCP server + skill

Generate professional, editable **draw.io architecture diagrams** for Azure data solutions
(ADF · ADLS · Azure SQL · Power BI · Microsoft Fabric) from plain-language requests in Claude Code.

Two parts:

- **`mcp-server/`** — `drawio-mcp`, a TypeScript MCP server. Takes a semantic diagram spec
  (nodes/edges/lanes — no coordinates) and deterministically lays out a `.drawio` file with
  official Azure icons, swimlanes, orthogonal edges, title block, and legend.
- **`.claude/skills/architecture-diagrams/`** — the skill that teaches Claude a diagram
  taxonomy for data solutions (L1 conceptual → L2 solution dataflow → L3/L3-WH detail →
  current/future state), the team's conventions, and how to drive the server.

## Setup

```bash
cd mcp-server
npm install
npm run build
```

The server is registered for this project in `.mcp.json` (command: `node mcp-server/dist/index.js`).
Open Claude Code in this directory and the `drawio` MCP server + skill load automatically.

## Usage

Just ask, e.g.:

> "Draw the dataflow for the LOS project — vendor drops CSVs in S3 every 15 min, we copy to
> ADLS, load to SQL ODS, BI on Fabric."

Claude classifies the diagram type, asks for anything missing (it will always ask your lake
zone naming — it varies per project), and writes `output/<project>-<type>.drawio`.
Open it in draw.io (desktop, VS Code extension, or app.diagrams.net) to polish and export.

Try the built-in demo: `cd mcp-server && npm run demo` → `output/los-dataflow.drawio`.

## Agent

`.claude/agents/diagram-architect.md` defines a **diagram-architect** subagent that bundles the
skill knowledge with the drawio tools (plus PNG preview rendering). Say e.g. *"use the
diagram-architect to draw the dataflow for project X"* — or let Claude delegate to it
automatically. It returns the `.drawio` path, a rendered preview, and any open questions.

## MCP tools

| Tool | Purpose |
|---|---|
| `create_diagram` | Spec → laid-out `.drawio` file (+ `.spec.json` sidecar) |
| `update_diagram` | Add/update/remove nodes, edges, lanes; re-runs layout (needs the sidecar) |
| `read_diagram` | Parse any `.drawio` file (even compressed) into pages/nodes/edges |
| `list_icons` | Search the curated icon catalog (Azure, Fabric, AWS, generic, warehouse shapes) |

## Notes & limitations

- `update_diagram` regenerates from the `.spec.json` sidecar — **manual edits made inside
  draw.io are not merged back**. Iterate via Claude first; hand-polish in draw.io last.
- Microsoft Fabric/OneLake have no official draw.io icons yet; the server embeds custom
  look-alike SVGs. Swap in official icons in `mcp-server/src/icons.ts` when draw.io adds them.
- Diagrams stay as `.drawio` files by design; export PNG/SVG from the draw.io app when needed.
