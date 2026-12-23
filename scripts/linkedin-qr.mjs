// Writes public/images/linkedin-qr.svg from PROFILES.linkedin.
// Needs the `qrencode` binary. Run: node scripts/linkedin-qr.mjs
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";

const profiles = readFileSync("src/static/profiles.ts", "utf8");
const url = profiles.match(/linkedin: "([^"]+)"/)?.[1];
if (!url) throw new Error("No linkedin URL in src/static/profiles.ts");

// Level M, 2 modules of margin: the white tile around the image adds the rest
// of the quiet zone.
const raw = execFileSync(
  "qrencode",
  ["-t", "SVG", "-l", "M", "-m", "2", "-o", "-", url],
  { encoding: "utf8" },
);
const size = Number(raw.match(/viewBox="0 0 (\d+) \d+"/)[1]);
const offset = Number(raw.match(/translate\((\d+),/)[1]);

const rows = new Map();
const modules = raw.slice(raw.indexOf('id="Pattern"'));
for (const m of modules.matchAll(/<rect x="(\d+)" y="(\d+)" width="1"/g)) {
  const y = Number(m[2]);
  rows.set(y, [...(rows.get(y) ?? []), Number(m[1])]);
}

// One path, with each horizontal run of dark modules as a single rectangle.
let d = "";
for (const [y, xs] of [...rows].sort((a, b) => a[0] - b[0])) {
  xs.sort((a, b) => a - b);
  let start = xs[0];
  for (let i = 0; i < xs.length; i++) {
    if (xs[i + 1] === xs[i] + 1) continue;
    const width = xs[i] - start + 1;
    d += `M${start + offset} ${y + offset}h${width}v1h-${width}z`;
    start = xs[i + 1];
  }
}

writeFileSync(
  "public/images/linkedin-qr.svg",
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges"><title>${url}</title><path fill="#fff" d="M0 0h${size}v${size}H0z"/><path d="${d}"/></svg>\n`,
);
