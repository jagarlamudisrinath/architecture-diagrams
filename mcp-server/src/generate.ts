import * as fs from "node:fs";
import * as path from "node:path";
import { DiagramSpec, validateSpec } from "./spec.js";
import { layoutPage } from "./layout.js";
import { buildDrawioXml } from "./xml.js";
import { getIcon } from "./icons.js";

export interface GenerateResult {
  filePath: string;
  specPath: string;
  warnings: string[];
  summary: string;
}

export function specSidecarPath(filePath: string): string {
  return `${filePath}.spec.json`;
}

/**
 * Validates, lays out, and writes a .drawio file plus a JSON sidecar of the
 * spec (used by update_diagram to re-layout without losing semantics).
 */
export function generateDiagramFile(spec: DiagramSpec, filePath: string): GenerateResult {
  const problems = validateSpec(spec);
  if (problems.length) {
    throw new Error(`Invalid diagram spec:\n- ${problems.join("\n- ")}`);
  }

  const warnings: string[] = [];
  for (const page of spec.pages) {
    for (const n of page.nodes) {
      if (n.icon && !getIcon(n.icon)) {
        warnings.push(
          `node "${n.id}": unknown icon "${n.icon}" — rendered as a plain box (use list_icons to find valid keys)`
        );
      }
    }
  }

  const positioned = spec.pages.map(layoutPage);
  positioned.forEach((p, i) => {
    warnings.push(...p.warnings.map((w) => `page ${i + 1} ("${p.name}"): ${w}`));
  });
  const xml = buildDrawioXml(positioned);

  const abs = path.resolve(filePath);
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, xml, "utf8");
  const specPath = specSidecarPath(abs);
  fs.writeFileSync(specPath, JSON.stringify(spec, null, 2), "utf8");

  const pageLines = spec.pages
    .map((p, i) => `  ${i + 1}. "${p.name}" — ${p.nodes.length} nodes, ${p.edges.length} edges${p.lanes?.length ? `, ${p.lanes.length} lanes` : ""}`)
    .join("\n");
  const summary =
    `Wrote ${abs} (${spec.pages.length} page${spec.pages.length > 1 ? "s" : ""}):\n${pageLines}\n` +
    `Spec sidecar: ${specPath} (needed for update_diagram; manual draw.io edits are not merged back into it)`;

  return { filePath: abs, specPath, warnings, summary };
}

export function loadSidecarSpec(filePath: string): DiagramSpec | undefined {
  const p = specSidecarPath(path.resolve(filePath));
  if (!fs.existsSync(p)) return undefined;
  return JSON.parse(fs.readFileSync(p, "utf8")) as DiagramSpec;
}
