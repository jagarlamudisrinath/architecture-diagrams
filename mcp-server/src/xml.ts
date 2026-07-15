import { PositionedPage, GROUP_STYLE, laneStyle } from "./layout.js";

/** Serializes positioned pages into uncompressed .drawio (mxfile) XML. */

function attr(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/\n/g, "&#10;");
}

const TITLE_STYLE =
  "text;html=1;strokeColor=none;fillColor=none;align=left;verticalAlign=middle;whiteSpace=wrap;overflow=hidden;";
const LEGEND_STYLE =
  "text;html=1;strokeColor=#B9C2CC;fillColor=#FFFFFF;align=left;verticalAlign=top;spacing=8;rounded=1;arcSize=8;fontSize=11;";

function vertex(id: string, value: string, style: string, x: number, y: number, w: number, h: number): string {
  return (
    `        <mxCell id="${attr(id)}" value="${attr(value)}" style="${attr(style)}" vertex="1" parent="1">\n` +
    `          <mxGeometry x="${Math.round(x)}" y="${Math.round(y)}" width="${Math.round(w)}" height="${Math.round(h)}" as="geometry" />\n` +
    `        </mxCell>\n`
  );
}

function edge(
  id: string,
  value: string,
  style: string,
  source: string,
  target: string,
  labelPosition = 0,
  labelOffset?: { dx: number; dy: number },
  waypoints?: { x: number; y: number }[]
): string {
  const xAttr = value && labelPosition !== 0 ? ` x="${labelPosition}"` : "";
  const children: string[] = [];
  if (value && labelOffset) {
    children.push(
      `            <mxPoint as="offset" x="${Math.round(labelOffset.dx)}" y="${Math.round(labelOffset.dy)}" />\n`
    );
  }
  if (waypoints?.length) {
    children.push(
      `            <Array as="points">\n` +
        waypoints
          .map((p) => `              <mxPoint x="${Math.round(p.x)}" y="${Math.round(p.y)}" />\n`)
          .join("") +
        `            </Array>\n`
    );
  }
  const geo = children.length
    ? `          <mxGeometry${xAttr} relative="1" as="geometry">\n${children.join("")}          </mxGeometry>\n`
    : `          <mxGeometry${xAttr} relative="1" as="geometry" />\n`;
  return (
    `        <mxCell id="${attr(id)}" value="${attr(value)}" style="${attr(style)}" edge="1" parent="1" source="${attr(source)}" target="${attr(target)}">\n` +
    geo +
    `        </mxCell>\n`
  );
}

function pageXml(page: PositionedPage, index: number): string {
  let cells = "";

  // Title block
  cells += vertex(`title_${index}`, page.titleValue, TITLE_STYLE, 40, 16, Math.max(page.width - 320, 300), 52);

  // Legend (top-right)
  if (page.legendValue) {
    const rows = (page.legendValue.match(/<br>/g) ?? []).length + 1;
    cells += vertex(`legend_${index}`, page.legendValue, LEGEND_STYLE, page.width - 250, 16, 210, rows * 17 + 16);
  }

  // Lane bands (behind everything)
  for (const l of page.lanes) {
    cells += vertex(`lane_${l.id}`, l.label, laneStyle(l.color), l.x, l.y, l.width, l.height);
  }

  // Group boxes (behind nodes)
  page.groups.forEach((g, i) => {
    cells += vertex(`group_${index}_${i}`, g.name, GROUP_STYLE, g.x, g.y, g.width, g.height);
  });

  // Edges first, nodes after: nodes then paint over any edge segment that
  // passes through them (rank-skipping edges), keeping shapes clean.
  page.edges.forEach((e, i) => {
    cells += edge(
      `edge_${index}_${i}`,
      e.spec.label ?? "",
      e.style,
      e.spec.from,
      e.spec.to,
      e.labelPosition,
      e.labelOffset,
      e.waypoints
    );
  });

  // Nodes
  for (const n of page.nodes) {
    cells += vertex(n.spec.id, n.value, n.style, n.x, n.y, n.width, n.height);
  }

  const pw = Math.max(Math.ceil(page.width / 10) * 10, 850);
  const ph = Math.max(Math.ceil(page.height / 10) * 10, 500);
  return (
    `  <diagram id="page-${index + 1}" name="${attr(page.name)}">\n` +
    `    <mxGraphModel dx="1200" dy="700" grid="0" gridSize="10" guides="1" tooltips="1" connect="1" arrows="1" fold="1" page="1" pageScale="1" pageWidth="${pw}" pageHeight="${ph}" math="0" shadow="0">\n` +
    `      <root>\n` +
    `        <mxCell id="0" />\n` +
    `        <mxCell id="1" parent="0" />\n` +
    cells +
    `      </root>\n` +
    `    </mxGraphModel>\n` +
    `  </diagram>\n`
  );
}

export function buildDrawioXml(pages: PositionedPage[]): string {
  return (
    `<mxfile host="drawio-mcp" agent="drawio-mcp" version="24.7.7" type="device">\n` +
    pages.map(pageXml).join("") +
    `</mxfile>\n`
  );
}
