import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const DRAWIO_BIN = "/Applications/draw.io.app/Contents/MacOS/draw.io";

/**
 * Renders each page of a .drawio file to PNG via the draw.io desktop CLI.
 * The CLI ignores --page-index for PNG output, so multi-page files are split
 * into temporary single-page files and exported one by one.
 * Returns the written PNG paths (next to the .drawio file).
 */
export function exportPng(drawioPath: string): string[] {
  const abs = path.resolve(drawioPath);
  if (!fs.existsSync(abs)) throw new Error(`File not found: ${abs}`);
  if (!fs.existsSync(DRAWIO_BIN)) {
    throw new Error(
      `draw.io desktop not found at ${DRAWIO_BIN} — install it (brew install --cask drawio) ` +
        `or export manually from the draw.io app`
    );
  }
  const xml = fs.readFileSync(abs, "utf8");
  const pages = [...xml.matchAll(/<diagram\b[^>]*(?:\/>|>[\s\S]*?<\/diagram>)/g)].map((m) => m[0]);
  const base = abs.replace(/\.drawio$/i, "");

  if (pages.length <= 1) {
    const out = `${base}.png`;
    runExport(abs, out);
    return [out];
  }

  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "drawio-export-"));
  const outputs: string[] = [];
  try {
    pages.forEach((pageXml, i) => {
      const name = /name="([^"]*)"/.exec(pageXml)?.[1] ?? `page-${i + 1}`;
      const safe =
        name
          .replace(/[^A-Za-z0-9_-]+/g, "-")
          .replace(/^-+|-+$/g, "")
          .toLowerCase() || `page-${i + 1}`;
      const single = path.join(tmp, `page-${i}.drawio`);
      fs.writeFileSync(single, `<mxfile host="drawio-mcp">\n${pageXml}\n</mxfile>\n`, "utf8");
      const out = `${base}.${safe}.png`;
      runExport(single, out);
      outputs.push(out);
    });
  } finally {
    fs.rmSync(tmp, { recursive: true, force: true });
  }
  return outputs;
}

function runExport(input: string, output: string): void {
  try {
    execFileSync(DRAWIO_BIN, ["-x", "-f", "png", "--scale", "2", "-o", output, input], {
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 120_000,
    });
  } catch (err) {
    throw new Error(
      `draw.io PNG export failed for ${input}: ${err instanceof Error ? err.message : String(err)}`
    );
  }
  if (!fs.existsSync(output)) throw new Error(`draw.io export produced no file at ${output}`);
}
