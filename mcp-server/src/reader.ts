import * as fs from "node:fs";
import * as path from "node:path";
import * as zlib from "node:zlib";
import { XMLParser } from "fast-xml-parser";
import { ICONS } from "./icons.js";

/**
 * Reads any .drawio file (including ones saved compressed by the draw.io app)
 * and returns a semantic summary: pages, nodes, edges, containers.
 */

export interface ReadNode {
  id: string;
  label: string;
  icon?: string;
  style: string;
}

export interface ReadEdge {
  from: string;
  to: string;
  label: string;
}

export interface ReadPage {
  name: string;
  nodes: ReadNode[];
  edges: ReadEdge[];
}

const parser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  isArray: (name) => ["diagram", "mxCell", "object", "UserObject"].includes(name),
});

function stripHtml(v: string): string {
  return v
    .replace(/<br\s*\/?>/gi, " · ")
    .replace(/<[^>]+>/g, "")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .trim();
}

/** Reverse-maps a style string to a catalog icon key when possible. */
function styleToIconKey(style: string): string | undefined {
  const img = /image=([^;]+)/.exec(style)?.[1];
  const res = /resIcon=([^;]+)/.exec(style)?.[1];
  for (const icon of ICONS) {
    const iImg = /image=([^;]+)/.exec(icon.style)?.[1];
    const iRes = /resIcon=([^;]+)/.exec(icon.style)?.[1];
    if (img && iImg && img === iImg) return icon.key;
    if (res && iRes && res === iRes) return icon.key;
  }
  return undefined;
}

function inflateDiagramText(text: string): string {
  const data = Buffer.from(text.trim(), "base64");
  const inflated = zlib.inflateRawSync(data).toString("utf8");
  return decodeURIComponent(inflated);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function collectCells(model: any): { vertices: any[]; edges: any[] } {
  const root = model?.root ?? {};
  const vertices: any[] = [];
  const edges: any[] = [];
  const plain = (root.mxCell ?? []) as any[];
  const wrapped = [...(root.object ?? []), ...(root.UserObject ?? [])] as any[];

  for (const c of plain) {
    if (c["@_vertex"] === "1") vertices.push(c);
    else if (c["@_edge"] === "1") edges.push(c);
  }
  // <object label="..."><mxCell .../></object> wrappers (draw.io metadata cells)
  for (const o of wrapped) {
    const inner = Array.isArray(o.mxCell) ? o.mxCell[0] : o.mxCell;
    if (!inner) continue;
    const merged = { ...inner, "@_id": o["@_id"], "@_value": o["@_label"] ?? "" };
    if (inner["@_vertex"] === "1") vertices.push(merged);
    else if (inner["@_edge"] === "1") edges.push(merged);
  }
  return { vertices, edges };
}

export function readDrawioFile(filePath: string): ReadPage[] {
  const abs = path.resolve(filePath);
  const xml = fs.readFileSync(abs, "utf8");
  const doc = parser.parse(xml);
  const mxfile = doc.mxfile;
  if (!mxfile) throw new Error(`${abs} is not a draw.io file (no <mxfile> root)`);

  const pages: ReadPage[] = [];
  for (const d of mxfile.diagram ?? []) {
    let model = d.mxGraphModel;
    if (!model && typeof d["#text"] === "string" && d["#text"].trim()) {
      // compressed page content
      const innerXml = inflateDiagramText(d["#text"]);
      model = parser.parse(innerXml).mxGraphModel;
    }
    if (!model) {
      pages.push({ name: d["@_name"] ?? "?", nodes: [], edges: [] });
      continue;
    }
    const { vertices, edges } = collectCells(model);
    const nodes: ReadNode[] = vertices
      .filter((v) => {
        const style: string = v["@_style"] ?? "";
        // skip decoration cells (titles, legends, lanes, groups)
        const id: string = v["@_id"] ?? "";
        return !/^(title_|legend_|lane_|group_)/.test(id) && !style.startsWith("text;");
      })
      .map((v) => ({
        id: v["@_id"],
        label: stripHtml(v["@_value"] ?? ""),
        icon: styleToIconKey(v["@_style"] ?? ""),
        style: v["@_style"] ?? "",
      }));
    const edgeList: ReadEdge[] = edges.map((e) => ({
      from: e["@_source"] ?? "?",
      to: e["@_target"] ?? "?",
      label: stripHtml(e["@_value"] ?? ""),
    }));
    pages.push({ name: d["@_name"] ?? "?", nodes, edges: edgeList });
  }
  return pages;
}
