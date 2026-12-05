#!/usr/bin/env node
/**
 * Generate Swiss Editorial (V1) transparent SVG assets and README.md
 * from data/profile.json and data/icons.json.
 * Usage:
 *   node scripts/generate-profile.mjs [--live] [--check]
 */
import fs from "node:fs";
import path from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v === undefined ? true : v];
  })
);

const rootDir = path.resolve(args.root || process.cwd());
const dataDir = path.join(rootDir, "data");
const profile = JSON.parse(fs.readFileSync(path.join(dataDir, "profile.json"), "utf8"));
const icons = JSON.parse(fs.readFileSync(path.join(dataDir, "icons.json"), "utf8"));

const isCheck = Boolean(args.check);
const dynamicBase = args.live
  ? profile.liveOutputBase
  : profile.dynamicAssetBase || "assets/generated";

const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

function esc(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function renderBrandIcon(iconKey, x, y, size, mode) {
  const entry = icons[iconKey];
  if (!entry) return "";
  let inner = entry.inner;
  if (entry.monochrome && entry.defaultColor) {
    const fillCol = entry.defaultColor[mode];
    inner = inner.replace(/fill="(?!none)[^"]*"/g, `fill="${fillCol}"`);
    return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${entry.viewBox}" fill="${fillCol}">${inner}</svg>`;
  }
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${entry.viewBox}">${inner}</svg>`;
}

function buildHeroSvg(mode) {
  const isDark = mode === "dark";
  const fg = isDark ? "#f0f6fc" : "#1f2328";
  const sub = isDark ? "#8b949e" : "#57606a";
  const muted = isDark ? "#6e7681" : "#6e7781";
  const line = isDark ? "#21262d" : "#d8dee4";
  const accent = isDark ? "#79c0ff" : "#0969da";
  const { identity } = profile;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="848" height="146" viewBox="0 0 848 146" role="img" aria-label="${esc(identity.nameDisplay)} — ${esc(identity.headline)}">
  <style>
    @keyframes sweep { 0% { transform: translateX(-180px); opacity: 0; } 25% { opacity: 0.7; } 75% { opacity: 0.7; } 100% { transform: translateX(860px); opacity: 0; } }
    .pulseLine { animation: sweep 7.5s ease-in-out infinite; }
  </style>
  <text x="0" y="20" font-family="${MONO}" font-size="10.5" font-weight="600" letter-spacing="1.6" fill="${muted}">HARBIN UNIVERSITY OF SCIENCE AND TECHNOLOGY · IOT ENGINEERING</text>
  <text x="0" y="76" font-family="${SANS}" font-size="44" font-weight="750" letter-spacing="-0.8" fill="${fg}">${esc(identity.nameDisplay)}</text>
  <text x="848" y="74" text-anchor="end" font-family="${SANS}" font-size="20" font-weight="500" fill="${muted}">${esc(identity.nameZh)}</text>

  <line x1="0" y1="98" x2="848" y2="98" stroke="${line}" stroke-width="1"/>
  <rect x="0" y="97.2" width="120" height="1.6" fill="${accent}" class="pulseLine"/>

  <text x="0" y="128" font-family="${SANS}" font-size="16" font-weight="500" fill="${sub}">Edge Intelligence  ·  Embedded Systems  ·  Hardware–Software Co-Design</text>
</svg>`;
}

function buildStackSvg(mode) {
  const isDark = mode === "dark";
  const fg = isDark ? "#f0f6fc" : "#1f2328";
  const muted = isDark ? "#6e7681" : "#6e7781";
  const line = isDark ? "#21262d" : "#d8dee4";

  const cats = [
    { name: "LANGUAGES", items: profile.techStack.categories[0].items },
    { name: "AI &amp; DEPLOY", items: profile.techStack.categories[1].items },
    { name: "EMBEDDED", items: profile.techStack.categories[2].items },
  ];

  const rows = cats
    .map((cat, idx) => {
      const y = idx * 42;
      let x = 130;
      const elems = cat.items
        .map((it) => {
          const hasIcon = Boolean(it.icon && icons[it.icon]);
          const iconSvg = hasIcon ? renderBrandIcon(it.icon, x, y + 9, 16, mode) : "";
          const tx = hasIcon ? x + 22 : x;
          const w = Math.round(it.label.length * 7.4 + (hasIcon ? 40 : 20));
          const out = `${iconSvg}<text x="${tx}" y="${y + 22}" font-family="${SANS}" font-size="13.5" font-weight="500" fill="${fg}">${esc(it.label)}</text>`;
          x += w;
          return out;
        })
        .join("");
      const divider = idx < 2 ? `<line x1="0" y1="${y + 39}" x2="848" y2="${y + 39}" stroke="${line}" stroke-width="1"/>` : "";
      return `<text x="0" y="${y + 22}" font-family="${MONO}" font-size="10.5" font-weight="600" letter-spacing="1.1" fill="${muted}">${cat.name}</text>${elems}${divider}`;
    })
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="848" height="122" viewBox="0 0 848 122" role="img" aria-label="Technical Stack">
  ${rows}
</svg>`;
}

function themedImg(darkPath, lightPath, alt, extraAttrs = "") {
  const attrs = extraAttrs ? " " + extraAttrs : "";
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="${darkPath}"><source media="(prefers-color-scheme: light)" srcset="${lightPath}"><img alt="${esc(alt)}" src="${darkPath}"${attrs}></picture>`;
}

function buildReadme() {
  const { identity, portals, featuredProjects, moreOpenSource, researchInterests, techStack, honors, honorsFootnote, footer } = profile;
  const [p0, p1, p2, p3] = featuredProjects;

  const focusLine = researchInterests.map((r) => r.title).join(" · ");
  const aiToolsLine = techStack.aiWorkflowTools.items.map((i) => i.label).join(" · ");
  const honorsRows = honors
    .map((h) => `- **${h.year}** · **${h.award}** — ${h.competition}${h.note ? ` *(${h.note})*` : ""}`)
    .join("\n");
  const moreRows = moreOpenSource
    .map((r) => `- **[${r.name}](${r.url})** — ${r.summary}`)
    .join("\n");

  function projectItem(p, showBadge = true) {
    const chips = p.tags.map((t) => `\`${t}\``).join(" · ");
    const suffix = showBadge ? ` · *${p.badge}*` : "";
    return `- **[${p.title}](${p.url})** — ${p.summary}  \n  <sub>${chips}${suffix}</sub>`;
  }

  return `<!-- Auto-generated from data/profile.json via scripts/generate-profile.mjs -->
<!-- Edit data/profile.json then run: node scripts/generate-profile.mjs --live -->

${themedImg("assets/banners/hero-dark.svg", "assets/banners/hero-light.svg", `${identity.nameDisplay} — ${identity.headline}`)}

**[Academic Homepage ↗](${portals.academic.url})** &nbsp;·&nbsp; **[3D Keyboard Portfolio ↗](${portals.interactive.url})** &nbsp;·&nbsp; [${portals.email.address}](${portals.email.url}) &nbsp;·&nbsp; 中文：[学术](${portals.academic.zhUrl}) / [交互](${portals.interactive.zhUrl})

---

${identity.about}

**Research Focus** — ${focusLine}

### Selected Work

${projectItem(p0, true)}
${projectItem(p1, true)}
${projectItem(p2, true)}
${projectItem(p3, false)}

<details>
<summary>More open-source repositories</summary>

${moreRows}

</details>

### Stack

${themedImg("assets/stack/tech-stack-dark.svg", "assets/stack/tech-stack-light.svg", "Technical Stack: Python, C++, C, Linux, Git, CMake, PyTorch, OpenCV, ONNX, NVIDIA GPU, RKNN, Ascend CANN, FPGA, Rockchip, ESP32, Raspberry Pi, Qt, MQTT")}

<sub>Daily AI workflow: ${aiToolsLine}</sub>

### Selected Honors

${honorsRows}

<sub>${honorsFootnote.replace("Academic Homepage", `[Academic Homepage](${portals.academic.url}#honors)`)}</sub>

### Activity

${themedImg(`${dynamicBase}/github-snake-dark.svg`, `${dynamicBase}/github-snake-light.svg`, "Contribution Snake Animation")}

<sub>*${footer}*</sub>
`;
}

const generatedFiles = new Map();
for (const mode of ["dark", "light"]) {
  generatedFiles.set(`assets/banners/hero-${mode}.svg`, buildHeroSvg(mode));
  generatedFiles.set(`assets/stack/tech-stack-${mode}.svg`, buildStackSvg(mode));
}
generatedFiles.set("README.md", buildReadme());

if (isCheck) {
  let mismatches = 0;
  for (const [relPath, expected] of generatedFiles) {
    const full = path.join(rootDir, relPath);
    if (!fs.existsSync(full)) {
      console.error(`MISSING: ${relPath}`);
      mismatches++;
      continue;
    }
    const actual = fs.readFileSync(full, "utf8");
    if (actual !== expected) {
      console.error(`DRIFT: ${relPath} differs from data/profile.json generator output`);
      mismatches++;
    }
    if (relPath.endsWith(".svg")) {
      if (/<script\b|<foreignObject\b|\bon\w+\s*=|https?:\/\/(?!www\.w3\.org)/i.test(actual)) {
        console.error(`SECURITY: ${relPath} failed SVG safety check`);
        mismatches++;
      }
    }
  }
  if (mismatches > 0) {
    console.error(`Check failed with ${mismatches} issue(s). Run: node scripts/generate-profile.mjs --live`);
    process.exit(1);
  }
  console.log(`OK: All ${generatedFiles.size} generated files match data/profile.json and pass SVG safety checks.`);
} else {
  for (const [relPath, content] of generatedFiles) {
    const full = path.join(rootDir, relPath);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, "utf8");
  }
  console.log(`Generated ${generatedFiles.size} files for Swiss Editorial V1 (dynamicBase="${dynamicBase}") at ${rootDir}`);
}
