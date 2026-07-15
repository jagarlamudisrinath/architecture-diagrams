import { EdgeSpec, NodeSpec, PageSpec } from "./spec.js";
import { FALLBACK_BOX, getIcon } from "./icons.js";

/**
 * Deterministic layered swimlane layout:
 *  - ranks (longest path from sources) become left-to-right columns
 *  - lanes become full-width horizontal bands, in declared order
 *  - nodes stack vertically inside their lane/column slot
 * Same spec always produces the same geometry.
 */

const MARGIN = 40;
const TITLE_H = 70;
const COL_GAP = 110;
const ROW_GAP = 34;
const LANE_PAD = 24;
const LANE_HEADER = 26;
const LANE_GAP = 16;
const GROUP_PAD = 16;
const LABEL_RESERVE = 30; // room under icon shapes whose label sits outside

export interface PlacedNode {
  spec: NodeSpec;
  x: number;
  y: number;
  width: number;
  height: number;
  style: string;
  value: string; // html label
  rank: number;
}

export interface PlacedLane {
  id: string;
  label: string;
  color: string; // preset name
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlacedGroup {
  name: string;
  x: number;
  y: number;
  width: number;
  height: number;
}

export interface PlacedEdge {
  spec: EdgeSpec;
  style: string;
  /** Label position along the edge, mxGeometry relative x in [-1..1] (0 = midpoint). */
  labelPosition: number;
  /** Pixel offset applied to the label after relative positioning (collision avoidance). */
  labelOffset?: { dx: number; dy: number };
  /** Explicit route waypoints (sweep-back edges route under their band). */
  waypoints?: { x: number; y: number }[];
}

export interface PositionedPage {
  name: string;
  titleValue: string;
  legendValue?: string;
  width: number;
  height: number;
  lanes: PlacedLane[];
  groups: PlacedGroup[];
  nodes: PlacedNode[];
  edges: PlacedEdge[];
  warnings: string[];
}

const LANE_FILLS: Record<string, { fill: string; stroke: string }> = {
  azure: { fill: "#EAF3FB", stroke: "#7EA6C9" },
  aws: { fill: "#FDF1E4", stroke: "#E0A75E" },
  onprem: { fill: "#F2F2F2", stroke: "#999999" },
  vendor: { fill: "#F0EAF7", stroke: "#9673A6" },
  fabric: { fill: "#E6F5F3", stroke: "#3FBFA8" },
  neutral: { fill: "#FFFFFF", stroke: "#BBBBBB" },
};

export function laneStyle(color: string): string {
  const c = LANE_FILLS[color] ?? LANE_FILLS.neutral;
  return (
    `rounded=0;whiteSpace=wrap;html=1;fillColor=${c.fill};strokeColor=${c.stroke};` +
    "verticalAlign=top;align=left;spacingLeft=10;spacingTop=6;fontSize=12;fontStyle=1;" +
    "fontColor=#33475B;movable=1;resizable=1;"
  );
}

export const GROUP_STYLE =
  "rounded=1;whiteSpace=wrap;html=1;dashed=1;dashPattern=4 4;fillColor=none;" +
  "strokeColor=#7F8C9B;verticalAlign=top;align=left;spacingLeft=8;spacingTop=4;" +
  "fontSize=11;fontStyle=2;fontColor=#5B6B7C;";

function esc(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function nodeValue(n: NodeSpec): string {
  let v = `<b>${esc(n.label)}</b>`;
  if (n.sublabel) v += `<br><font style="font-size:10px" color="#6B7885">${esc(n.sublabel)}</font>`;
  return v;
}

function applyHighlight(style: string, highlight: string | undefined, isImage: boolean): string {
  if (!highlight) return style;
  const colors: Record<string, string> = { new: "#00A651", changed: "#E6A817", removed: "#C62828" };
  const c = colors[highlight];
  if (!c) return style;
  let extra = isImage ? `imageBorder=${c};strokeWidth=2;` : `strokeColor=${c};strokeWidth=2;`;
  extra += `fontColor=${c};`;
  if (highlight === "removed") extra += "dashed=1;opacity=60;";
  return style + extra;
}

function edgeStyle(kind: string | undefined, pinStr: string): string {
  let s =
    "edgeStyle=orthogonalEdgeStyle;rounded=1;html=1;jettySize=auto;orthogonalLoop=1;" +
    "fontSize=11;labelBackgroundColor=#FFFFFF;strokeColor=#5B6B7C;";
  if (kind === "control") s += "dashed=1;dashPattern=6 4;strokeColor=#8A97A5;";
  if (kind === "bulk") s += "strokeWidth=3;";
  return s + pinStr;
}

function pins(exit?: [number, number], entry?: [number, number]): string {
  let s = "";
  if (exit) s += `exitX=${exit[0]};exitY=${exit[1]};exitDx=0;exitDy=0;`;
  if (entry) s += `entryX=${entry[0]};entryY=${entry[1]};entryDx=0;entryDy=0;`;
  return s;
}

/**
 * Deterministic back-edge detection: honor explicit `back: true` edges, then
 * DFS over the rest (true sources first, spec order) marking edges that close
 * a cycle. Back edges keep their drawn direction but are excluded from ranking
 * so round-trip flows can't scramble the columns.
 */
function findBackEdges(nodes: NodeSpec[], edges: EdgeSpec[]): Set<EdgeSpec> {
  const ids = new Set(nodes.map((n) => n.id));
  const valid = edges.filter((e) => ids.has(e.from) && ids.has(e.to) && e.from !== e.to);
  const back = new Set<EdgeSpec>(valid.filter((e) => e.back));
  const adj = new Map<string, EdgeSpec[]>();
  const indeg = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  for (const e of valid) {
    if (e.back) continue;
    adj.set(e.from, [...(adj.get(e.from) ?? []), e]);
    indeg.set(e.to, (indeg.get(e.to) ?? 0) + 1);
  }
  const state = new Map<string, number>(); // undef = new, 1 = on stack, 2 = done
  const visit = (id: string) => {
    state.set(id, 1);
    for (const e of adj.get(id) ?? []) {
      const s = state.get(e.to);
      if (s === 1) back.add(e);
      else if (s === undefined) visit(e.to);
    }
    state.set(id, 2);
  };
  const roots = [...nodes.filter((n) => indeg.get(n.id) === 0), ...nodes];
  for (const n of roots) if (state.get(n.id) === undefined) visit(n.id);
  return back;
}

/** Longest-path ranking over forward edges (back edges excluded → acyclic). */
function computeRanks(nodes: NodeSpec[], edges: EdgeSpec[], back: Set<EdgeSpec>): Map<string, number> {
  const rank = new Map<string, number>(nodes.map((n) => [n.id, 0]));
  const valid = edges.filter(
    (e) => rank.has(e.from) && rank.has(e.to) && e.from !== e.to && !back.has(e)
  );
  for (let pass = 0; pass < nodes.length + 1; pass++) {
    let changed = false;
    for (const e of valid) {
      const target = rank.get(e.from)! + 1;
      if (target > rank.get(e.to)! && target < nodes.length) {
        rank.set(e.to, target);
        changed = true;
      }
    }
    if (!changed) break;
  }
  return rank;
}

interface Dim {
  width: number;
  height: number;
  style: string;
  labelOutside: boolean;
}

function nodeDim(n: NodeSpec): Dim {
  const icon = n.icon ? getIcon(n.icon) : undefined;
  const base = icon ?? FALLBACK_BOX;
  const labelOutside = base.style.includes("verticalLabelPosition=bottom");
  let height = base.height;
  if (!labelOutside) {
    // Text renders inside the box — grow it so long labels/sublabels don't clip.
    const usable = base.width - 12;
    const labelLines = Math.max(1, Math.ceil((n.label.length * 7.5) / usable));
    const subLines = n.sublabel ? Math.ceil((n.sublabel.length * 5.8) / usable) : 0;
    height = Math.max(base.height, 12 + labelLines * 16 + subLines * 13);
  }
  return { width: base.width, height, style: base.style, labelOutside };
}

export function layoutPage(page: PageSpec): PositionedPage {
  const warnings: string[] = [];
  const backEdges = findBackEdges(page.nodes, page.edges);
  for (const e of backEdges) {
    if (!e.back) {
      warnings.push(
        `cycle broken at ${e.from} -> ${e.to} (drawn as a sweep-back edge); if a different edge ` +
          `is the semantic return leg, set back:true on that edge instead`
      );
    }
  }
  const ranks = computeRanks(page.nodes, page.edges, backEdges);
  const dims = new Map(page.nodes.map((n) => [n.id, nodeDim(n)]));
  const maxRank = Math.max(0, ...[...ranks.values()]);

  // Column widths and x centers
  const colW: number[] = [];
  for (let r = 0; r <= maxRank; r++) {
    const ws = page.nodes.filter((n) => ranks.get(n.id) === r).map((n) => dims.get(n.id)!.width);
    colW.push(ws.length ? Math.max(...ws) : 0);
  }

  // Icon labels render outside (below) the shape and can be wider than it —
  // pad the outermost columns so text doesn't clip at the lane/canvas edge.
  const labelOverhang = (n: NodeSpec) => {
    const d = dims.get(n.id)!;
    if (!d.labelOutside) return 0;
    const est = Math.max(n.label.length * 7.5, (n.sublabel?.length ?? 0) * 5.6);
    return Math.max(0, (Math.min(est, 260) - d.width) / 2);
  };
  const edgeColPad = (r: number) =>
    Math.max(0, ...page.nodes.filter((n) => ranks.get(n.id) === r).map(labelOverhang));
  const leftPad = edgeColPad(0);
  const rightPad = edgeColPad(maxRank);

  const contentX0 = MARGIN + LANE_PAD + leftPad;
  const colCenter: number[] = [];
  let cx = contentX0;
  for (let r = 0; r <= maxRank; r++) {
    colCenter.push(cx + colW[r] / 2);
    cx += colW[r] + COL_GAP;
  }
  const contentW = cx - COL_GAP - contentX0 + rightPad;

  // Lane bands (implicit single unnamed band when no lanes declared)
  const declaredLanes = page.lanes ?? [];
  const laneIds = declaredLanes.map((l) => l.id);
  const hasUnassigned = page.nodes.some((n) => !n.lane || !laneIds.includes(n.lane));
  const bandIds = declaredLanes.length
    ? [...laneIds, ...(hasUnassigned ? ["__other__"] : [])]
    : ["__all__"];

  const bandOf = (n: NodeSpec) =>
    declaredLanes.length ? (n.lane && laneIds.includes(n.lane) ? n.lane : "__other__") : "__all__";

  const slotH = (n: NodeSpec) => {
    const d = dims.get(n.id)!;
    return d.height + (d.labelOutside ? LABEL_RESERVE : 0);
  };

  // Band inner heights = tallest stacked column within the band
  const bandInnerH = new Map<string, number>();
  for (const b of bandIds) {
    let inner = 0;
    for (let r = 0; r <= maxRank; r++) {
      const stack = page.nodes.filter((n) => bandOf(n) === b && ranks.get(n.id) === r);
      if (!stack.length) continue;
      const h = stack.reduce((s, n) => s + slotH(n), 0) + (stack.length - 1) * ROW_GAP;
      inner = Math.max(inner, h);
    }
    bandInnerH.set(b, Math.max(inner, 40));
  }

  const drawnBands = declaredLanes.length > 0;
  const topY = MARGIN + TITLE_H;
  const bandY = new Map<string, number>();
  let y = topY;
  for (const b of bandIds) {
    bandY.set(b, y);
    y += bandInnerH.get(b)! + 2 * LANE_PAD + (drawnBands ? LANE_HEADER + LANE_GAP : 0);
  }
  const totalH = y + MARGIN;
  const laneWidth = contentW + 2 * LANE_PAD;

  const lanes: PlacedLane[] = drawnBands
    ? bandIds.map((b) => {
        const def = declaredLanes.find((l) => l.id === b);
        return {
          id: b,
          label: def?.label ?? "Other",
          color: def?.color ?? "neutral",
          x: MARGIN,
          y: bandY.get(b)!,
          width: laneWidth,
          height: bandInnerH.get(b)! + 2 * LANE_PAD + LANE_HEADER,
        };
      })
    : [];

  // Crossing reduction: one deterministic barycenter pass — order each
  // band×rank stack by the mean vertical order of its rank-1 neighbours.
  // Stacks containing grouped nodes keep spec order so group boxes stay tight.
  const stacks = new Map<string, NodeSpec[]>();
  const yIndex = new Map<string, number>();
  for (let r = 0; r <= maxRank; r++) {
    let idx = 0;
    for (const b of bandIds) {
      let stack = page.nodes.filter((n) => bandOf(n) === b && ranks.get(n.id) === r);
      if (r > 0 && stack.length > 1 && !stack.some((n) => n.group)) {
        const bary = new Map<string, number>();
        for (const n of stack) {
          const nbs = page.edges
            .filter((e) => e.from === n.id || e.to === n.id)
            .map((e) => (e.from === n.id ? e.to : e.from))
            .filter((o) => ranks.get(o) === r - 1 && yIndex.has(o))
            .map((o) => yIndex.get(o)!);
          if (nbs.length) bary.set(n.id, nbs.reduce((s, v) => s + v, 0) / nbs.length);
        }
        const connected = stack.filter((n) => bary.has(n.id));
        const sorted = [...connected].sort((a, c) => bary.get(a.id)! - bary.get(c.id)!);
        let ci = 0;
        stack = stack.map((n) => (bary.has(n.id) ? sorted[ci++] : n));
      }
      for (const n of stack) yIndex.set(n.id, idx++);
      stacks.set(`${b}|${r}`, stack);
    }
  }

  // Place nodes
  const nodes: PlacedNode[] = [];
  for (const b of bandIds) {
    for (let r = 0; r <= maxRank; r++) {
      const stack = stacks.get(`${b}|${r}`) ?? [];
      if (!stack.length) continue;
      const stackH = stack.reduce((s, n) => s + slotH(n), 0) + (stack.length - 1) * ROW_GAP;
      const innerTop = bandY.get(b)! + (drawnBands ? LANE_HEADER : 0) + LANE_PAD;
      let ny = innerTop + (bandInnerH.get(b)! - stackH) / 2;
      for (const n of stack) {
        const d = dims.get(n.id)!;
        const isImage = d.style.startsWith("image") || d.style.includes("shape=mxgraph.aws4");
        nodes.push({
          spec: n,
          x: colCenter[r] - d.width / 2,
          y: ny,
          width: d.width,
          height: d.height,
          style: applyHighlight(d.style, n.highlight, isImage),
          value: nodeValue(n),
          rank: r,
        });
        ny += slotH(n) + ROW_GAP;
      }
    }
  }

  // Groups: dashed bounding boxes around members
  const groupNames = [...new Set(page.nodes.map((n) => n.group).filter(Boolean))] as string[];
  const groups: PlacedGroup[] = groupNames.map((g) => {
    const members = nodes.filter((n) => n.spec.group === g);
    const x0 = Math.min(...members.map((m) => m.x)) - GROUP_PAD;
    const y0 = Math.min(...members.map((m) => m.y)) - GROUP_PAD - 14;
    const x1 = Math.max(
      ...members.map((m) => m.x + m.width)
    ) + GROUP_PAD;
    const y1 = Math.max(
      ...members.map((m) => m.y + m.height + (dims.get(m.spec.id)!.labelOutside ? LABEL_RESERVE - 6 : 0))
    ) + GROUP_PAD;
    return { name: g, x: x0, y: y0, width: x1 - x0, height: y1 - y0 };
  });

  // --- Edges: connection pins, sweep-back routing, label stagger + collision pass ---
  const placedById = new Map(nodes.map((p) => [p.spec.id, p]));
  const bandIdx = new Map(bandIds.map((b, i) => [b, i]));
  const bandBottom = (b: string) =>
    bandY.get(b)! + bandInnerH.get(b)! + 2 * LANE_PAD + (drawnBands ? LANE_HEADER : 0);

  // Modeled orthogonal route per edge (from the pins we set) so label anchors
  // land on the real path, not a straight-line approximation.
  const geoms: { x: number; y: number }[][] = [];
  const edges: PlacedEdge[] = page.edges.map((e) => {
    const s = placedById.get(e.from)!;
    const t = placedById.get(e.to)!;
    const span = (ranks.get(e.to) ?? 0) - (ranks.get(e.from) ?? 0);
    const isBack = backEdges.has(e) || span < 0;
    const sb = bandIdx.get(bandOf(s.spec)) ?? 0;
    const tb = bandIdx.get(bandOf(t.spec)) ?? 0;
    const mid = (p: PlacedNode) => ({ x: p.x + p.width / 2, y: p.y + p.height / 2 });
    const rightMid = (p: PlacedNode) => ({ x: p.x + p.width, y: p.y + p.height / 2 });
    const leftMid = (p: PlacedNode) => ({ x: p.x, y: p.y + p.height / 2 });
    const topMid = (p: PlacedNode) => ({ x: p.x + p.width / 2, y: p.y });

    let pinStr = "";
    let poly: { x: number; y: number }[];
    let waypoints: { x: number; y: number }[] | undefined;

    if (!isBack && span > 0) {
      pinStr = pins([1, 0.5], [0, 0.5]);
      const sp = rightMid(s);
      const tp = leftMid(t);
      const mx = (sp.x + tp.x) / 2;
      poly =
        Math.abs(sp.y - tp.y) < 2
          ? [sp, tp]
          : [sp, { x: mx, y: sp.y }, { x: mx, y: tp.y }, tp];
    } else if (isBack && sb === tb) {
      // Return edge within one band: sweep under the band along a fixed
      // channel, dropping down clear of the source/target hanging labels.
      pinStr = pins([1, 0.5], [0, 0.5]);
      const sp = rightMid(s);
      const tp = leftMid(t);
      const sweepY = bandBottom(bandOf(s.spec)) - 10;
      const outX = s.x + s.width + labelOverhang(s.spec) + 12;
      const inX = t.x - labelOverhang(t.spec) - 12;
      waypoints = [
        { x: outX, y: sp.y },
        { x: outX, y: sweepY },
        { x: inX, y: sweepY },
        { x: inX, y: tp.y },
      ];
      poly = [sp, ...waypoints, tp];
    } else if (sb !== tb && (isBack || span === 0)) {
      // Vertical hops between bands: avoid the label text hanging under icon
      // shapes — exit/enter via the top or via a horizontal side, never the bottom.
      if (tb < sb) {
        const fromRight = mid(s).x >= mid(t).x;
        pinStr = pins([0.5, 0], [fromRight ? 1 : 0, 0.5]);
        const sp = topMid(s);
        const tp = fromRight ? rightMid(t) : leftMid(t);
        poly = [sp, { x: sp.x, y: tp.y }, tp];
      } else {
        const toRight = mid(t).x >= mid(s).x;
        pinStr = pins([toRight ? 1 : 0, 0.5], [0.5, 0]);
        const sp = toRight ? rightMid(s) : leftMid(s);
        const tp = topMid(t);
        poly = [sp, { x: tp.x, y: sp.y }, tp];
      }
    } else {
      poly = [mid(s), mid(t)];
    }
    geoms.push(poly);
    return {
      spec: e,
      style: edgeStyle(e.kind, pinStr),
      labelPosition: 0,
      waypoints,
    };
  });

  // Point at fraction f (0..1 by arc length) of a polyline + local orientation.
  const anchorAt = (poly: { x: number; y: number }[], f: number) => {
    const lens: number[] = [];
    let total = 0;
    for (let i = 0; i < poly.length - 1; i++) {
      const l = Math.abs(poly[i + 1].x - poly[i].x) + Math.abs(poly[i + 1].y - poly[i].y);
      lens.push(l);
      total += l;
    }
    let d = Math.max(0, Math.min(total, f * total));
    for (let i = 0; i < lens.length; i++) {
      if (d > lens[i] && i < lens.length - 1) {
        d -= lens[i];
        continue;
      }
      const a = poly[i];
      const b = poly[i + 1];
      const t = lens[i] ? d / lens[i] : 0;
      return {
        x: a.x + (b.x - a.x) * t,
        y: a.y + (b.y - a.y) * t,
        horiz: Math.abs(b.x - a.x) >= Math.abs(b.y - a.y),
      };
    }
    const last = poly[poly.length - 1];
    return { x: last.x, y: last.y, horiz: true };
  };

  // Label placement: for each label, sample candidate positions along its
  // modeled route (plus small perpendicular nudges) and take the least-
  // overlapping one, preferring the middle of the route and the line itself.
  // Deterministic and oscillation-free by construction.
  const labelW = (text: string) => Math.min(text.length * 6.2 + 8, 300);
  const obstacles = nodes.map((n) => {
    const d = dims.get(n.spec.id)!;
    const lw = d.labelOutside
      ? Math.max(
          n.width,
          Math.min(Math.max(n.spec.label.length * 7.5, (n.spec.sublabel?.length ?? 0) * 5.6), 260)
        )
      : n.width;
    return {
      x: n.x - (lw - n.width) / 2,
      y: n.y,
      w: lw,
      h: n.height + (d.labelOutside ? LABEL_RESERVE : 0),
    };
  });
  type Box = { x: number; y: number; w: number; h: number };
  const overlapArea = (a: Box, b: Box) => {
    const w = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
    const h = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y);
    return w > 0 && h > 0 ? w * h : 0;
  };
  const placedLabels: Box[] = [];
  edges.forEach((pe, i) => {
    if (!pe.spec.label) return;
    const poly = geoms[i];
    const w = labelW(pe.spec.label);
    const h = 16;
    let best: { score: number; f: number; box: Box; ax: number; ay: number } | undefined;
    for (let f = 0.12; f <= 0.881; f += 0.04) {
      const a = anchorAt(poly, f);
      for (const perp of [0, -18, 18, -36, 36, -54, 54]) {
        const cx = a.x + (a.horiz ? 0 : perp);
        const cy = a.y + (a.horiz ? perp : 0);
        const box: Box = {
          x: Math.min(Math.max(cx - w / 2, MARGIN + 4), MARGIN + laneWidth - w - 4),
          y: cy - h / 2,
          w,
          h,
        };
        let score = Math.abs(f - 0.5) * 40 + Math.abs(perp) * 1.5;
        for (const ob of obstacles) score += overlapArea(box, ob) * 10;
        for (const pl of placedLabels) score += overlapArea(box, pl) * 10;
        if (!best || score < best.score - 1e-9) best = { score, f, box, ax: a.x, ay: a.y };
      }
    }
    if (!best) return;
    placedLabels.push(best.box);
    pe.labelPosition = Math.round((2 * best.f - 1) * 100) / 100;
    const dx = Math.round(best.box.x + w / 2 - best.ax);
    const dy = Math.round(best.box.y + h / 2 - best.ay);
    if (dx || dy) pe.labelOffset = { dx, dy };
  });

  // Title block + optional legend
  const title = esc(page.title ?? page.name);
  const subtitle = page.subtitle ? `<br><font style="font-size:11px" color="#6B7885">${esc(page.subtitle)}</font>` : "";
  const titleValue = `<font style="font-size:18px"><b>${title}</b></font>${subtitle}`;

  const kinds = new Set(page.edges.map((e) => e.kind ?? "data"));
  const highlights = new Set(page.nodes.map((n) => n.highlight).filter(Boolean));
  const wantLegend = page.legend ?? (kinds.size > 1 || highlights.size > 0);
  let legendValue: string | undefined;
  if (wantLegend) {
    const rows: string[] = [];
    if (kinds.has("data")) rows.push(`<font color="#5B6B7C">───▶</font> data flow`);
    if (kinds.has("control")) rows.push(`<font color="#8A97A5">- - ▶</font> control / trigger`);
    if (kinds.has("bulk")) rows.push(`<font color="#5B6B7C"><b>━━▶</b></font> bulk load`);
    if (highlights.has("new")) rows.push(`<font color="#00A651">■</font> new component`);
    if (highlights.has("changed")) rows.push(`<font color="#E6A817">■</font> changed`);
    if (highlights.has("removed")) rows.push(`<font color="#C62828">■</font> retired`);
    legendValue = `<b>Legend</b><br>${rows.join("<br>")}`;
  }

  const width = Math.max(MARGIN + laneWidth + MARGIN, 600);
  return { name: page.name, titleValue, legendValue, width, height: totalH, lanes, groups, nodes, edges, warnings };
}
