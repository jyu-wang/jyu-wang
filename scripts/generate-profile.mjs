#!/usr/bin/env node
/**
 * Generate all static SVG assets and README.md from data/profile.json and data/icons.json.
 * Usage:
 *   node scripts/generate-profile.mjs [--scheme=minimal-tech|interactive-tech] [--live]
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
const profilePath = path.join(dataDir, "profile.json");
const iconsPath = path.join(dataDir, "icons.json");

const profile = JSON.parse(fs.readFileSync(profilePath, "utf8"));
const icons = JSON.parse(fs.readFileSync(iconsPath, "utf8"));

const scheme = args.scheme || profile.scheme || "minimal-tech";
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

function wrapLines(text, maxChars) {
  const words = text.split(/\s+/);
  const lines = [];
  let current = "";
  for (const w of words) {
    if ((current + " " + w).trim().length <= maxChars) {
      current = (current + " " + w).trim();
    } else {
      if (current) lines.push(current);
      current = w;
    }
  }
  if (current) lines.push(current);
  return lines;
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function writeOut(relPath, content) {
  const full = path.join(rootDir, relPath);
  ensureDir(path.dirname(full));
  fs.writeFileSync(full, content, "utf8");
}

function getPalette(schemeName, mode) {
  const isDark = mode === "dark";
  if (schemeName === "minimal-tech") {
    return isDark
      ? {
          bg1: "#0b111d",
          bg2: "#101829",
          card: "#111927",
          cardAlt: "#162033",
          border: "#223049",
          borderAccent: "#2e4a70",
          text: "#f1f5f9",
          textSub: "#94a3b8",
          textMuted: "#64748b",
          accent: "#38bdf8",
          accent2: "#3b82f6",
          accentSoft: "#162844",
          badgeBg: "#13233a",
          badgeBorder: "#25466d",
          badgeText: "#7dd3fc",
          pillBg: "#0f172a",
          pillBorder: "#26334a",
          pillText: "#cbd5e1",
          amberBg: "#251c10",
          amberBorder: "#6b4c1b",
          amberText: "#fbbf24",
          green: "#34d399",
          gridStroke: "#38bdf8",
        }
      : {
          bg1: "#f8fafc",
          bg2: "#eef4fb",
          card: "#ffffff",
          cardAlt: "#f1f5f9",
          border: "#dbe4f0",
          borderAccent: "#93c5fd",
          text: "#0f172a",
          textSub: "#475569",
          textMuted: "#64748b",
          accent: "#0284c7",
          accent2: "#2563eb",
          accentSoft: "#e0f2fe",
          badgeBg: "#eff6ff",
          badgeBorder: "#bfdbfe",
          badgeText: "#1d4ed8",
          pillBg: "#f8fafc",
          pillBorder: "#cbd5e1",
          pillText: "#334155",
          amberBg: "#fef3c7",
          amberBorder: "#f59e0b",
          amberText: "#b45309",
          green: "#059669",
          gridStroke: "#25577b",
        };
  }
  // interactive-tech
  return isDark
    ? {
        bg1: "#090c14",
        bg2: "#121728",
        card: "#111625",
        cardAlt: "#171e33",
        border: "#252e4a",
        borderAccent: "#4f46e5",
        text: "#f8fafc",
        textSub: "#a5b4fc",
        textMuted: "#7c8aa6",
        accent: "#6bb8ec",
        accent2: "#5865f2",
        accent3: "#8b5cf6",
        accentSoft: "#1d2345",
        badgeBg: "#1b2142",
        badgeBorder: "#434c91",
        badgeText: "#93c5fd",
        pillBg: "#13192b",
        pillBorder: "#2a3454",
        pillText: "#cbd5e1",
        keyTop: "#1c233b",
        keySide: "#0e1222",
        keyRim: "#394675",
        green: "#34d399",
        gridStroke: "#6bb8ec",
      }
    : {
        bg1: "#f1f5f9",
        bg2: "#e8eef9",
        card: "#ffffff",
        cardAlt: "#f4f7fb",
        border: "#cbd5e1",
        borderAccent: "#6366f1",
        text: "#0f172a",
        textSub: "#334155",
        textMuted: "#64748b",
        accent: "#0284c7",
        accent2: "#4f46e5",
        accent3: "#7c3aed",
        accentSoft: "#e0e7ff",
        badgeBg: "#eef2ff",
        badgeBorder: "#c7d2fe",
        badgeText: "#4338ca",
        pillBg: "#f8fafc",
        pillBorder: "#cbd5e1",
        pillText: "#334155",
        keyTop: "#ffffff",
        keySide: "#cbd5e1",
        keyRim: "#94a3b8",
        green: "#059669",
        gridStroke: "#4f46e5",
      };
}

function renderBrandIcon(iconKey, x, y, size, mode) {
  const entry = icons[iconKey];
  if (!entry) return "";
  let inner = entry.inner;
  if (entry.monochrome && entry.defaultColor) {
    const fillCol = entry.defaultColor[mode];
    // Replace any explicit fill or wrap in fill group
    inner = inner.replace(/fill="(?!none)[^"]*"/g, `fill="${fillCol}"`);
    return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${entry.viewBox}" fill="${fillCol}">${inner}</svg>`;
  }
  return `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="${entry.viewBox}">${inner}</svg>`;
}

function buildHeroMinimal(mode) {
  const p = getPalette("minimal-tech", mode);
  const { identity } = profile;
  const isDark = mode === "dark";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="270" viewBox="0 0 1200 270" role="img" aria-label="${esc(identity.nameDisplay)} — ${esc(identity.headline)}">
  <defs>
    <linearGradient id="heroBg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${p.bg1}"/>
      <stop offset="100%" stop-color="${p.bg2}"/>
    </linearGradient>
    <linearGradient id="accentGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${p.accent}"/>
      <stop offset="100%" stop-color="${p.accent2}"/>
    </linearGradient>
    <radialGradient id="halo" cx="82%" cy="46%" r="42%">
      <stop offset="0%" stop-color="${p.accent}" stop-opacity="${isDark ? "0.18" : "0.14"}"/>
      <stop offset="100%" stop-color="${p.accent}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="techGrid" width="40" height="40" patternUnits="userSpaceOnUse">
      <path d="M 40 0 L 0 0 0 40" fill="none" stroke="${p.gridStroke}" stroke-width="0.7" stroke-opacity="${isDark ? "0.08" : "0.09"}"/>
    </pattern>
    <style>
      @keyframes pulseFlow {
        0% { stroke-dashoffset: 160; opacity: 0.25; }
        50% { opacity: 0.95; }
        100% { stroke-dashoffset: 0; opacity: 0.25; }
      }
      @keyframes softBeacon {
        0%, 100% { opacity: 0.45; }
        50% { opacity: 1; }
      }
      .trace-anim { stroke-dasharray: 28 132; animation: pulseFlow 4.2s linear infinite; }
      .trace-anim-2 { stroke-dasharray: 20 140; animation: pulseFlow 5.6s linear infinite reverse; }
      .beacon { animation: softBeacon 3.2s ease-in-out infinite; }
    </style>
  </defs>

  <rect x="1" y="1" width="1198" height="268" rx="18" fill="url(#heroBg)" stroke="${p.border}" stroke-width="1.5"/>
  <rect x="1" y="1" width="1198" height="268" rx="18" fill="url(#techGrid)"/>
  <rect x="1" y="1" width="1198" height="268" rx="18" fill="url(#halo)"/>
  <rect x="2" y="2" width="1196" height="3" rx="1.5" fill="url(#accentGrad)" opacity="0.85"/>

  <!-- Left typography column -->
  <g transform="translate(56, 48)">
    <rect x="0" y="0" width="296" height="24" rx="12" fill="${p.badgeBg}" stroke="${p.badgeBorder}" stroke-width="1"/>
    <circle cx="15" cy="12" r="3.5" fill="${p.accent}" class="beacon"/>
    <text x="27" y="16" font-family="${MONO}" font-size="11" font-weight="600" letter-spacing="1.1" fill="${p.badgeText}">HARDWARE × EDGE AI RESEARCH</text>

    <text x="0" y="78" font-family="${SANS}" font-size="48" font-weight="800" letter-spacing="1.2" fill="${p.text}">${esc(identity.nameUpper)}</text>
    <rect x="380" y="47" width="84" height="30" rx="8" fill="${p.cardAlt}" stroke="${p.borderAccent}" stroke-width="1"/>
    <text x="422" y="67" text-anchor="middle" font-family="${SANS}" font-size="15" font-weight="600" fill="${p.textSub}">${esc(identity.nameZh)}</text>

    <text x="0" y="118" font-family="${SANS}" font-size="22" font-weight="650" fill="url(#accentGrad)">${esc(identity.headline)}</text>
    <text x="0" y="150" font-family="${SANS}" font-size="15.5" fill="${p.textSub}">${esc(identity.subheadline)}</text>

    <line x1="0" y1="173" x2="620" y2="173" stroke="${p.border}" stroke-width="1"/>
    <text x="0" y="196" font-family="${MONO}" font-size="12.5" fill="${p.textMuted}">${esc(identity.affiliation)}  ·  ${esc(identity.major)}  ·  2024–2028</text>
  </g>

  <!-- Right architectural silicon die & PCB trace graphic -->
  <g transform="translate(765, 32)">
    <!-- PCB trace paths -->
    <path d="M 10 104 L 90 104 L 114 80 L 160 80" fill="none" stroke="${p.borderAccent}" stroke-width="1.4" opacity="0.55"/>
    <path d="M 10 104 L 90 104 L 114 80 L 160 80" fill="none" stroke="${p.accent}" stroke-width="2" class="trace-anim"/>
    <path d="M 30 144 L 106 144 L 128 122 L 160 122" fill="none" stroke="${p.borderAccent}" stroke-width="1.4" opacity="0.55"/>
    <path d="M 30 144 L 106 144 L 128 122 L 160 122" fill="none" stroke="${p.accent2}" stroke-width="2" class="trace-anim-2"/>
    <path d="M 294 82 L 348 82 L 372 106 L 410 106" fill="none" stroke="${p.borderAccent}" stroke-width="1.4" opacity="0.55"/>
    <path d="M 294 82 L 348 82 L 372 106 L 410 106" fill="none" stroke="${p.accent}" stroke-width="2" class="trace-anim"/>
    <path d="M 294 128 L 365 128 L 385 148 L 410 148" fill="none" stroke="${p.borderAccent}" stroke-width="1.4" opacity="0.55"/>

    <!-- Solder pads -->
    <circle cx="10" cy="104" r="3.5" fill="${p.accent}"/>
    <circle cx="30" cy="144" r="3.5" fill="${p.accent2}"/>
    <circle cx="410" cy="106" r="3.5" fill="${p.accent}"/>
    <circle cx="410" cy="148" r="3.5" fill="${p.borderAccent}"/>

    <!-- Chip pins top & bottom -->
    <g stroke="${p.borderAccent}" stroke-width="2" stroke-linecap="round">
      <line x1="184" y1="28" x2="184" y2="38"/><line x1="204" y1="28" x2="204" y2="38"/><line x1="224" y1="28" x2="224" y2="38"/><line x1="244" y1="28" x2="244" y2="38"/><line x1="264" y1="28" x2="264" y2="38"/>
      <line x1="184" y1="170" x2="184" y2="180"/><line x1="204" y1="170" x2="204" y2="180"/><line x1="224" y1="170" x2="224" y2="180"/><line x1="244" y1="170" x2="244" y2="180"/><line x1="264" y1="170" x2="264" y2="180"/>
    </g>

    <!-- Silicon package -->
    <rect x="160" y="38" width="134" height="132" rx="14" fill="${p.card}" stroke="${p.borderAccent}" stroke-width="1.6"/>
    <rect x="174" y="52" width="106" height="104" rx="9" fill="${p.cardAlt}" stroke="${p.border}" stroke-width="1"/>
    <!-- Internal NPU / FPGA blocks -->
    <rect x="184" y="62" width="40" height="36" rx="5" fill="${p.badgeBg}" stroke="${p.badgeBorder}" stroke-width="1"/>
    <text x="204" y="84" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${p.accent}">NPU</text>
    <rect x="230" y="62" width="40" height="36" rx="5" fill="${p.badgeBg}" stroke="${p.badgeBorder}" stroke-width="1"/>
    <text x="250" y="84" text-anchor="middle" font-family="${MONO}" font-size="10.5" font-weight="700" fill="${p.accent2}">FPGA</text>
    <rect x="184" y="106" width="86" height="38" rx="5" fill="${p.pillBg}" stroke="${p.border}" stroke-width="1"/>
    <text x="227" y="123" text-anchor="middle" font-family="${MONO}" font-size="9.5" font-weight="600" fill="${p.textSub}">EDGE PIPELINE</text>
    <text x="227" y="137" text-anchor="middle" font-family="${MONO}" font-size="8.5" fill="${p.textMuted}">INT8 · PCIe · RTOS</text>
  </g>
</svg>`;
}

function buildHeroInteractive(mode) {
  const p = getPalette("interactive-tech", mode);
  const { identity } = profile;
  const isDark = mode === "dark";

  // Helper for isometric 3D-feel beveled keycap tile
  function keyTile(x, y, w, h, code, sub, glowCol) {
    return `<g transform="translate(${x}, ${y})">
      <!-- Switch housing shadow -->
      <rect x="0" y="6" width="${w}" height="${h}" rx="12" fill="${p.keySide}" stroke="${p.border}" stroke-width="1.2"/>
      <!-- Under-glow rim -->
      <rect x="2" y="2" width="${w - 4}" height="${h - 4}" rx="11" fill="none" stroke="${glowCol}" stroke-width="1.4" opacity="${isDark ? "0.75" : "0.55"}"/>
      <!-- Keycap top face -->
      <rect x="3" y="0" width="${w - 6}" height="${h - 6}" rx="10" fill="${p.keyTop}" stroke="${p.keyRim}" stroke-width="1.1"/>
      <rect x="7" y="4" width="${w - 14}" height="${h - 16}" rx="7" fill="${p.cardAlt}" opacity="0.55"/>
      <circle cx="${w - 15}" cy="13" r="3" fill="${glowCol}" class="ledPulse"/>
      <text x="15" y="30" font-family="${MONO}" font-size="17" font-weight="800" fill="${p.text}">${esc(code)}</text>
      <text x="15" y="48" font-family="${MONO}" font-size="10" font-weight="600" fill="${p.textMuted}">${esc(sub)}</text>
    </g>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="305" viewBox="0 0 1200 305" role="img" aria-label="${esc(identity.nameDisplay)} — ${esc(identity.headline)}">
  <defs>
    <linearGradient id="heroBgInt" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="${p.bg1}"/>
      <stop offset="100%" stop-color="${p.bg2}"/>
    </linearGradient>
    <linearGradient id="brandBeam" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${p.accent}"/>
      <stop offset="52%" stop-color="${p.accent2}"/>
      <stop offset="100%" stop-color="${p.accent3}"/>
    </linearGradient>
    <radialGradient id="clusterGlow" cx="79%" cy="50%" r="36%">
      <stop offset="0%" stop-color="${p.accent2}" stop-opacity="${isDark ? "0.28" : "0.14"}"/>
      <stop offset="60%" stop-color="${p.accent}" stop-opacity="${isDark ? "0.10" : "0.06"}"/>
      <stop offset="100%" stop-color="${p.accent}" stop-opacity="0"/>
    </radialGradient>
    <pattern id="dotMatrix" width="22" height="22" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1" fill="${p.gridStroke}" fill-opacity="${isDark ? "0.16" : "0.14"}"/>
    </pattern>
    <style>
      @keyframes streamFlow {
        0% { stroke-dashoffset: 240; }
        100% { stroke-dashoffset: 0; }
      }
      @keyframes ledGlow {
        0%, 100% { opacity: 0.45; }
        50% { opacity: 1; }
      }
      @keyframes cursorBlink {
        0%, 49% { opacity: 1; }
        50%, 100% { opacity: 0.15; }
      }
      .dataStream { stroke-dasharray: 32 208; animation: streamFlow 4s linear infinite; }
      .dataStream2 { stroke-dasharray: 24 216; animation: streamFlow 5.2s linear infinite reverse; }
      .ledPulse { animation: ledGlow 2.8s ease-in-out infinite; }
      .cursor { animation: cursorBlink 1.3s step-end infinite; }
    </style>
  </defs>

  <rect x="1" y="1" width="1198" height="303" rx="20" fill="url(#heroBgInt)" stroke="${p.border}" stroke-width="1.6"/>
  <rect x="1" y="1" width="1198" height="303" rx="20" fill="url(#dotMatrix)"/>
  <rect x="1" y="1" width="1198" height="303" rx="20" fill="url(#clusterGlow)"/>
  <rect x="2" y="2" width="1196" height="4" rx="2" fill="url(#brandBeam)"/>

  <!-- Animated circuit bus connecting identity & keycap deck -->
  <path d="M 54 252 L 640 252 L 672 224 L 745 224" fill="none" stroke="${p.border}" stroke-width="1.3"/>
  <path d="M 54 252 L 640 252 L 672 224 L 745 224" fill="none" stroke="url(#brandBeam)" stroke-width="2" class="dataStream"/>
  <path d="M 685 74 L 716 74 L 736 96 L 760 96" fill="none" stroke="${p.border}" stroke-width="1.3"/>
  <path d="M 685 74 L 716 74 L 736 96 L 760 96" fill="none" stroke="${p.accent}" stroke-width="2" class="dataStream2"/>

  <!-- Left Identity Block -->
  <g transform="translate(56, 46)">
    <rect x="0" y="0" width="238" height="25" rx="6" fill="${p.badgeBg}" stroke="${p.badgeBorder}" stroke-width="1"/>
    <circle cx="14" cy="12.5" r="3.5" fill="${p.green}" class="ledPulse"/>
    <text x="26" y="16.5" font-family="${MONO}" font-size="11" font-weight="700" letter-spacing="0.8" fill="${p.badgeText}">PORTFOLIO // HARDWARE × AI</text>

    <text x="0" y="84" font-family="${SANS}" font-size="52" font-weight="800" letter-spacing="1.4" fill="${p.text}">${esc(identity.nameUpper)}</text>
    <rect x="404" y="52" width="90" height="32" rx="8" fill="${p.accentSoft}" stroke="${p.borderAccent}" stroke-width="1.1"/>
    <text x="449" y="73" text-anchor="middle" font-family="${SANS}" font-size="15.5" font-weight="700" fill="${p.textSub}">${esc(identity.nameZh)}</text>

    <text x="0" y="128" font-family="${SANS}" font-size="23" font-weight="700" fill="url(#brandBeam)">${esc(identity.headline)}</text>
    <text x="0" y="162" font-family="${SANS}" font-size="15.5" fill="${isDark ? "#cbd5e1" : "#475569"}">${esc(identity.subheadline)}</text>

    <!-- Terminal telemetry prompt -->
    <g transform="translate(0, 188)">
      <rect x="0" y="0" width="576" height="34" rx="8" fill="${p.card}" stroke="${p.border}" stroke-width="1.1"/>
      <text x="14" y="21" font-family="${MONO}" font-size="12.5" fill="${p.accent}">$&gt;</text>
      <text x="38" y="21" font-family="${MONO}" font-size="12" fill="${p.textMuted}">HUST · IoT Engineering (2024–2028) · Edge Vision · Co-Design</text>
      <rect x="524" y="11" width="8" height="13" rx="1" fill="${p.accent}" class="cursor"/>
    </g>
  </g>

  <!-- Right 3D Keycap Hardware Cluster (echoing 3D keyboard portfolio) -->
  <g transform="translate(756, 36)">
    <!-- Aluminum keyboard frame -->
    <rect x="0" y="0" width="388" height="232" rx="18" fill="${p.card}" stroke="${p.border}" stroke-width="1.6"/>
    <rect x="10" y="10" width="368" height="212" rx="13" fill="${p.cardAlt}" stroke="${p.border}" stroke-width="1"/>
    <!-- Status bar inside frame -->
    <circle cx="28" cy="28" r="4" fill="${p.accent}"/>
    <circle cx="42" cy="28" r="4" fill="${p.accent2}"/>
    <circle cx="56" cy="28" r="4" fill="${p.accent3}"/>
    <text x="358" y="32" text-anchor="end" font-family="${MONO}" font-size="10" font-weight="700" letter-spacing="0.8" fill="${p.textMuted}">4-KEY CLUSTER // JYU-WANG</text>

    <!-- 2x2 Keycap Grid -->
    ${keyTile(24, 48, 162, 72, "AI", "Edge Inference", p.accent)}
    ${keyTile(202, 48, 162, 72, "FPGA", "Hardware RTL", p.accent2)}
    ${keyTile(24, 134, 162, 72, "NPU", "INT8 · RKNN/CANN", p.accent3)}
    ${keyTile(202, 134, 162, 72, "IoT", "RTOS · Embedded", p.green)}
  </g>
</svg>`;
}

function buildPortalButton(schemeName, mode, kind) {
  const p = getPalette(schemeName, mode);
  const { portals } = profile;
  const isDark = mode === "dark";

  if (schemeName === "minimal-tech") {
    let bg = p.card;
    let border = p.border;
    let titleColor = p.text;
    let subColor = p.textMuted;
    let accentBar = p.accent;
    let label = "";
    let sub = "";
    let glyph = "";

    if (kind === "academic") {
      bg = isDark ? "#111a2b" : "#ffffff";
      border = isDark ? "#284166" : "#bfdbfe";
      accentBar = isDark ? "#38bdf8" : "#25577b";
      label = portals.academic.label;
      sub = portals.academic.sublabel;
      glyph = `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" fill="none" stroke="${accentBar}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    } else if (kind === "interactive") {
      bg = isDark ? "#151a36" : "#eff6ff";
      border = isDark ? "#434c91" : "#a5b4fc";
      accentBar = isDark ? "#818cf8" : "#4f46e5";
      label = portals.interactive.label;
      sub = portals.interactive.sublabel;
      glyph = `<rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke="${accentBar}" stroke-width="1.8"/><rect x="6.5" y="8.5" width="3" height="2.5" rx="0.6" fill="${accentBar}"/><rect x="10.5" y="8.5" width="3" height="2.5" rx="0.6" fill="${accentBar}"/><rect x="14.5" y="8.5" width="3" height="2.5" rx="0.6" fill="${accentBar}"/><rect x="7.5" y="13" width="9" height="2.4" rx="0.8" fill="${accentBar}"/>`;
    } else {
      bg = p.card;
      border = p.border;
      accentBar = p.green;
      label = portals.email.label;
      sub = portals.email.address;
      glyph = `<rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="${accentBar}" stroke-width="1.8"/><path d="M4 7l8 5.5L20 7" fill="none" stroke="${accentBar}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
    }

    return `<svg xmlns="http://www.w3.org/2000/svg" width="268" height="58" viewBox="0 0 268 58" role="img" aria-label="${esc(label)}">
  <rect x="1" y="1" width="266" height="56" rx="12" fill="${bg}" stroke="${border}" stroke-width="1.4"/>
  <rect x="12" y="13" width="32" height="32" rx="8" fill="${p.cardAlt}" stroke="${border}" stroke-width="1"/>
  <svg x="18" y="19" width="20" height="20" viewBox="0 0 24 24">${glyph}</svg>
  <text x="56" y="25" font-family="${SANS}" font-size="13.5" font-weight="700" fill="${titleColor}">${esc(label)}</text>
  <text x="56" y="42" font-family="${MONO}" font-size="10.5" fill="${subColor}">${esc(sub)}</text>
  <text x="249" y="34" text-anchor="end" font-family="${SANS}" font-size="15" font-weight="700" fill="${accentBar}">↗</text>
</svg>`;
  }

  // interactive-tech: keycap-bevel CTA cards with bold Interactive signature style
  let topFill = p.keyTop;
  let sideFill = p.keySide;
  let borderCol = p.border;
  let titleCol = p.text;
  let subCol = p.textMuted;
  let iconBg = p.cardAlt;
  let accentCol = p.accent;
  let label = "";
  let sub = "";
  let glyph = "";

  if (kind === "academic") {
    topFill = isDark ? "#162033" : "#ffffff";
    sideFill = isDark ? "#0d1320" : "#cbd5e1";
    borderCol = isDark ? "#2b4269" : "#bfdbfe";
    accentCol = isDark ? "#6bb8ec" : "#25577b";
    label = portals.academic.label;
    sub = "Minimalist · Papers & CV";
    glyph = `<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" fill="none" stroke="${accentCol}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  } else if (kind === "interactive") {
    topFill = isDark ? "url(#btnGradDark)" : "url(#btnGradLight)";
    sideFill = isDark ? "#191c42" : "#3730a3";
    borderCol = isDark ? "#5865f2" : "#4338ca";
    titleCol = "#ffffff";
    subCol = "#dbeafe";
    iconBg = "rgba(255,255,255,0.14)";
    accentCol = "#93c5fd";
    label = portals.interactive.label;
    sub = "3D Keyboard Portfolio";
    glyph = `<rect x="3" y="5" width="18" height="14" rx="3" fill="none" stroke="#ffffff" stroke-width="1.8"/><rect x="6.5" y="8.5" width="3" height="2.5" rx="0.6" fill="#ffffff"/><rect x="10.5" y="8.5" width="3" height="2.5" rx="0.6" fill="#ffffff"/><rect x="14.5" y="8.5" width="3" height="2.5" rx="0.6" fill="#ffffff"/><rect x="7.5" y="13" width="9" height="2.4" rx="0.8" fill="#ffffff"/>`;
  } else {
    topFill = isDark ? "#131828" : "#f8fafc";
    sideFill = isDark ? "#0a0d17" : "#cbd5e1";
    borderCol = p.border;
    accentCol = p.green;
    label = portals.email.label;
    sub = portals.email.address;
    glyph = `<rect x="3" y="5" width="18" height="14" rx="2.5" fill="none" stroke="${accentCol}" stroke-width="1.8"/><path d="M4 7l8 5.5L20 7" fill="none" stroke="${accentCol}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" width="268" height="64" viewBox="0 0 268 64" role="img" aria-label="${esc(label)}">
  <defs>
    <linearGradient id="btnGradDark" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#222959"/>
      <stop offset="100%" stop-color="#3c4699"/>
    </linearGradient>
    <linearGradient id="btnGradLight" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#4338ca"/>
      <stop offset="100%" stop-color="#2563eb"/>
    </linearGradient>
  </defs>
  <rect x="1" y="5" width="266" height="58" rx="13" fill="${sideFill}"/>
  <rect x="1" y="1" width="266" height="56" rx="13" fill="${topFill}" stroke="${borderCol}" stroke-width="1.4"/>
  <rect x="12" y="12" width="34" height="34" rx="9" fill="${iconBg}" stroke="${kind === "interactive" ? "rgba(255,255,255,0.22)" : borderCol}" stroke-width="1"/>
  <svg x="19" y="19" width="20" height="20" viewBox="0 0 24 24">${glyph}</svg>
  <text x="56" y="25" font-family="${SANS}" font-size="13.5" font-weight="750" fill="${titleCol}">${esc(label)}</text>
  <text x="56" y="42" font-family="${MONO}" font-size="10.2" fill="${subCol}">${esc(sub)}</text>
  <text x="249" y="34" text-anchor="end" font-family="${SANS}" font-size="15" font-weight="700" fill="${kind === "interactive" ? "#ffffff" : accentCol}">↗</text>
</svg>`;
}

function interestGlyph(type, stroke) {
  switch (type) {
    case "inference":
      return `<rect x="5" y="5" width="14" height="14" rx="2.5" fill="none" stroke="${stroke}" stroke-width="1.7"/><rect x="9" y="9" width="6" height="6" rx="1" fill="${stroke}"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round"/>`;
    case "embedded":
      return `<rect x="3" y="6" width="18" height="12" rx="2.5" fill="none" stroke="${stroke}" stroke-width="1.7"/><circle cx="8" cy="12" r="2" fill="${stroke}"/><path d="M13 10h5M13 14h4" stroke="${stroke}" stroke-width="1.7" stroke-linecap="round"/>`;
    case "codesign":
      return `<rect x="3" y="4" width="8" height="7" rx="1.5" fill="none" stroke="${stroke}" stroke-width="1.7"/><rect x="13" y="13" width="8" height="7" rx="1.5" fill="none" stroke="${stroke}" stroke-width="1.7"/><path d="M11 7.5h4.5a1.5 1.5 0 0 1 1.5 1.5V13M13 16.5H8.5A1.5 1.5 0 0 1 7 15v-4" fill="none" stroke="${stroke}" stroke-width="1.6" stroke-linecap="round"/>`;
    case "vision":
      return `<path d="M2 12s3.5-6 10-6 10 6 10 6-3.5 6-10 6-10-6-10-6z" fill="none" stroke="${stroke}" stroke-width="1.7"/><circle cx="12" cy="12" r="3" fill="none" stroke="${stroke}" stroke-width="1.7"/>`;
    default:
      return `<circle cx="6" cy="7" r="2.5" fill="none" stroke="${stroke}" stroke-width="1.7"/><circle cx="18" cy="7" r="2.5" fill="none" stroke="${stroke}" stroke-width="1.7"/><circle cx="12" cy="17" r="2.5" fill="none" stroke="${stroke}" stroke-width="1.7"/><path d="M8.3 8.5L10.7 15M15.7 8.5L13.3 15M8.5 7h7" stroke="${stroke}" stroke-width="1.5" stroke-linecap="round"/>`;
  }
}

function buildInterestChipSvg(schemeName, mode, item, idx) {
  const p = getPalette(schemeName, mode);
  const w = 260;
  const h = 54;
  const accent = idx % 2 === 0 ? p.accent : p.accent2;
  const topRail =
    schemeName === "interactive-tech"
      ? `<rect x="14" y="0" width="44" height="2.5" rx="1.2" fill="${accent}"/>`
      : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(item.title)}">
  <rect x="0.5" y="0.5" width="${w - 1}" height="${h - 1}" rx="12" fill="${p.card}" stroke="${p.border}" stroke-width="1.2"/>
  ${topRail}
  <rect x="11" y="11" width="32" height="32" rx="8" fill="${p.badgeBg}" stroke="${p.badgeBorder}" stroke-width="1"/>
  <svg x="17" y="17" width="20" height="20" viewBox="0 0 24 24">${interestGlyph(item.icon, accent)}</svg>
  <text x="52" y="25" font-family="${SANS}" font-size="12.5" font-weight="700" fill="${p.text}">${esc(item.title)}</text>
  <text x="52" y="41" font-family="${MONO}" font-size="10.2" fill="${p.textMuted}">${esc(item.short)}</text>
</svg>`;
}

function projectGlyph(type, p) {
  if (type === "adas") {
    return `<rect x="2" y="4" width="12" height="10" rx="2" fill="${p.badgeBg}" stroke="${p.accent}" stroke-width="1.4"/>
      <text x="8" y="11.5" text-anchor="middle" font-family="${MONO}" font-size="6.2" font-weight="700" fill="${p.accent}">FPGA</text>
      <path d="M14 9h4M14 13h4" stroke="${p.accent2}" stroke-width="1.4"/>
      <rect x="18" y="8" width="12" height="12" rx="2.5" fill="${p.badgeBg}" stroke="${p.accent2}" stroke-width="1.4"/>
      <text x="24" y="16.5" text-anchor="middle" font-family="${MONO}" font-size="6.2" font-weight="700" fill="${p.accent2}">NPU</text>`;
  }
  if (type === "huishu") {
    return `<circle cx="16" cy="12" r="9.5" fill="${p.badgeBg}" stroke="${p.green}" stroke-width="1.4"/>
      <path d="M10.5 12.5h2.5l1.5-4 2 7 1.5-3h3" fill="none" stroke="${p.green}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>`;
  }
  if (type === "polling") {
    return `<rect x="3" y="4" width="10" height="5" rx="1.5" fill="${p.accent}"/>
      <rect x="3" y="11" width="10" height="5" rx="1.5" fill="${p.accent2}"/>
      <rect x="3" y="18" width="10" height="5" rx="1.5" fill="${p.textMuted}"/>
      <path d="M14 6.5h4l3 7M14 13.5h7M14 20.5h4l3-7" fill="none" stroke="${p.accent}" stroke-width="1.4" stroke-linecap="round"/>
      <rect x="21" y="9" width="8" height="9" rx="2" fill="${p.badgeBg}" stroke="${p.accent}" stroke-width="1.4"/>`;
  }
  // portfolio
  return `<rect x="3" y="4" width="16" height="14" rx="2.5" fill="${p.cardAlt}" stroke="${p.borderAccent}" stroke-width="1.3"/>
    <rect x="12" y="9" width="16" height="14" rx="2.5" fill="${p.badgeBg}" stroke="${p.accent2}" stroke-width="1.4"/>
    <rect x="15" y="13" width="4" height="3" rx="0.8" fill="${p.accent}"/>
    <rect x="21" y="13" width="4" height="3" rx="0.8" fill="${p.accent2}"/>
    <rect x="15" y="18" width="10" height="2.2" rx="0.8" fill="${p.textSub}"/>`;
}

function buildProjectCard(schemeName, mode, proj) {
  const p = getPalette(schemeName, mode);
  const isInt = schemeName === "interactive-tech";
  const h = isInt ? 226 : 216;
  const lines = wrapLines(proj.summary, 52).slice(0, 3);

  // Measure tags cleanly
  let tagX = 22;
  const tagEls = proj.tags
    .map((t) => {
      const tw = Math.max(46, Math.round(t.length * 6.8 + 18));
      const el = `<rect x="${tagX}" y="${h - 42}" width="${tw}" height="22" rx="6" fill="${p.pillBg}" stroke="${p.pillBorder}" stroke-width="1"/>
        <text x="${tagX + tw / 2}" y="${h - 27.5}" text-anchor="middle" font-family="${MONO}" font-size="10.2" font-weight="600" fill="${p.pillText}">${esc(t)}</text>`;
      tagX += tw + 7;
      return el;
    })
    .join("\n    ");

  const badgeW = Math.round(proj.badge.length * 6.5 + 22);
  const topRail = isInt
    ? `<rect x="2" y="1" width="416" height="3.5" rx="1.75" fill="url(#cardRail-${proj.id})"/>`
    : `<rect x="22" y="1" width="56" height="2.5" rx="1.25" fill="${p.accent}"/>`;

  const descEls = lines
    .map(
      (line, i) =>
        `<text x="22" y="${98 + i * 19}" font-family="${SANS}" font-size="13" fill="${p.textSub}">${esc(line)}</text>`
    )
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="420" height="${h}" viewBox="0 0 420 ${h}" role="img" aria-label="${esc(proj.title)}">
  <defs>
    <linearGradient id="cardRail-${proj.id}" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${p.accent}"/>
      <stop offset="100%" stop-color="${p.accent2}"/>
    </linearGradient>
  </defs>
  <rect x="1" y="1" width="418" height="${h - 2}" rx="14" fill="${p.card}" stroke="${p.border}" stroke-width="1.4"/>
  ${topRail}

  <!-- Top row: project emblem + status badge -->
  <rect x="22" y="18" width="40" height="32" rx="8" fill="${p.cardAlt}" stroke="${p.border}" stroke-width="1"/>
  <svg x="26" y="21" width="32" height="26" viewBox="0 0 32 26">${projectGlyph(proj.iconType, p)}</svg>

  <rect x="${398 - badgeW}" y="22" width="${badgeW}" height="24" rx="12" fill="${p.badgeBg}" stroke="${p.badgeBorder}" stroke-width="1"/>
  <text x="${398 - badgeW / 2}" y="37.5" text-anchor="middle" font-family="${MONO}" font-size="10.2" font-weight="700" fill="${p.badgeText}">${esc(proj.badge)}</text>

  <!-- Title & description -->
  <text x="22" y="74" font-family="${SANS}" font-size="17" font-weight="750" fill="${p.text}">${esc(proj.title)}</text>
  ${descEls}

  <line x1="22" y1="${h - 56}" x2="398" y2="${h - 56}" stroke="${p.border}" stroke-width="1"/>

  <!-- Bottom tags & arrow -->
  ${tagEls}
  <text x="398" y="${h - 26}" text-anchor="end" font-family="${MONO}" font-size="12" font-weight="700" fill="${p.accent}">↗</text>
</svg>`;
}

function buildTechStackSvg(schemeName, mode) {
  const p = getPalette(schemeName, mode);
  const isInt = schemeName === "interactive-tech";
  const { categories, aiWorkflowTools } = profile.techStack;
  const totalW = 848;
  const rowH = isInt ? 78 : 72;
  const startY = 16;
  const footerY = startY + categories.length * (rowH + 10) + 6;
  const totalH = footerY + 72;

  function renderChip(item, x, y, w, h) {
    const hasIcon = Boolean(item.icon && icons[item.icon]);
    const tileFill = isInt ? p.keyTop : p.pillBg;
    const tileSide = isInt ? `<rect x="${x}" y="${y + 3}" width="${w}" height="${h}" rx="9" fill="${p.keySide}"/>` : "";
    const labelX = hasIcon ? x + 34 : x + w / 2;
    const anchor = hasIcon ? "start" : "middle";
    const iconMarkup = hasIcon ? renderBrandIcon(item.icon, x + 10, y + (h - 18) / 2, 18, mode) : "";
    const tagDot = !hasIcon
      ? `<circle cx="${x + 11}" cy="${y + h / 2}" r="2.5" fill="${p.accent}"/>`
      : "";
    const textX = !hasIcon ? x + 20 : labelX;
    const textAnchor = !hasIcon ? "start" : anchor;

    return `${tileSide}
      <rect x="${x}" y="${y}" width="${w}" height="${h}" rx="9" fill="${tileFill}" stroke="${p.border}" stroke-width="1.1"/>
      ${iconMarkup}${tagDot}
      <text x="${textX}" y="${y + h / 2 + 4}" text-anchor="${textAnchor}" font-family="${SANS}" font-size="12.5" font-weight="600" fill="${p.text}">${esc(item.label)}</text>`;
  }

  function chipWidth(item) {
    const hasIcon = Boolean(item.icon && icons[item.icon]);
    return Math.round(item.label.length * 7.4 + (hasIcon ? 48 : 34));
  }

  const rowsMarkup = categories
    .map((cat, idx) => {
      const y = startY + idx * (rowH + 10);
      let cx = 20;
      const chips = cat.items
        .map((item) => {
          const w = chipWidth(item);
          const chip = renderChip(item, cx, y + 32, w, 34);
          cx += w + 10;
          return chip;
        })
        .join("\n      ");

      const prefix = isInt ? `0${idx + 1} // ` : "";
      return `<g>
        <rect x="1" y="${y}" width="${totalW - 2}" height="${rowH}" rx="13" fill="${p.card}" stroke="${p.border}" stroke-width="1.2"/>
        <text x="20" y="${y + 21}" font-family="${MONO}" font-size="11" font-weight="700" letter-spacing="0.8" fill="${p.accent}">${esc(prefix + cat.title.toUpperCase())}</text>
        ${chips}
      </g>`;
    })
    .join("\n  ");

  let aiX = 205;
  const aiChips = aiWorkflowTools.items
    .map((item) => {
      const w = chipWidth(item);
      const chip = renderChip(item, aiX, footerY + 13, w, 34);
      aiX += w + 10;
      return chip;
    })
    .join("\n    ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${totalW}" height="${totalH}" viewBox="0 0 ${totalW} ${totalH}" role="img" aria-label="Technical Stack and AI Workflow Tools">
  ${rowsMarkup}
  <g>
    <rect x="1" y="${footerY}" width="${totalW - 2}" height="60" rx="13" fill="${p.cardAlt}" stroke="${p.border}" stroke-dasharray="4 3" stroke-width="1.2"/>
    <text x="20" y="${footerY + 26}" font-family="${MONO}" font-size="10.5" font-weight="700" letter-spacing="0.7" fill="${p.textMuted}">DAILY AI WORKFLOW</text>
    <text x="20" y="${footerY + 43}" font-family="${SANS}" font-size="11" fill="${p.textMuted}">Coding &amp; productivity assistants</text>
    ${aiChips}
  </g>
</svg>`;
}

function buildDividerSvg(schemeName, mode) {
  const p = getPalette(schemeName, mode);
  return `<svg xmlns="http://www.w3.org/2000/svg" width="848" height="20" viewBox="0 0 848 20" role="presentation" aria-hidden="true">
  <defs>
    <linearGradient id="divGrad" x1="0%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" stop-color="${p.border}" stop-opacity="0"/>
      <stop offset="25%" stop-color="${p.border}" stop-opacity="0.9"/>
      <stop offset="50%" stop-color="${p.accent}" stop-opacity="0.95"/>
      <stop offset="75%" stop-color="${p.border}" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="${p.border}" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <rect x="0" y="9.5" width="848" height="1.2" fill="url(#divGrad)"/>
  <circle cx="424" cy="10" r="3" fill="${p.accent}"/>
</svg>`;
}

function themedImg(darkPath, lightPath, alt, extraAttrs = "") {
  const attrs = extraAttrs ? " " + extraAttrs : "";
  return `<picture><source media="(prefers-color-scheme: dark)" srcset="${darkPath}"><source media="(prefers-color-scheme: light)" srcset="${lightPath}"><img alt="${esc(alt)}" src="${darkPath}"${attrs}></picture>`;
}

function buildReadme() {
  const { identity, portals, featuredProjects, moreOpenSource, researchInterests, honors, honorsFootnote, footer } = profile;
  const p0 = featuredProjects[0];
  const p1 = featuredProjects[1];
  const p2 = featuredProjects[2];
  const p3 = featuredProjects[3];

  const honorsRows = honors
    .map(
      (h) =>
        `- **${h.year}** · **${h.award}** — ${h.competition}${h.note ? ` *(${h.note})*` : ""}`
    )
    .join("\n");

  const moreRows = moreOpenSource
    .map((r) => `- **[${r.name}](${r.url})** — ${r.summary}`)
    .join("\n");

  const interestPics = researchInterests
    .map((it, idx) =>
      themedImg(
        `assets/interests/interest-${idx + 1}-dark.svg`,
        `assets/interests/interest-${idx + 1}-light.svg`,
        `${it.title} (${it.short})`,
        'width="258"'
      )
    )
    .join(" ");

  return `<!-- Auto-generated from data/profile.json via scripts/generate-profile.mjs -->
<!-- Switch scheme or dynamic asset base in data/profile.json, then run node scripts/generate-profile.mjs -->

<p align="center">
  <a href="${portals.academic.url}">${themedImg("assets/banners/hero-dark.svg", "assets/banners/hero-light.svg", `${identity.nameDisplay} — ${identity.headline}`)}</a>
</p>

<p align="center">
  <a href="${portals.academic.url}">${themedImg("assets/portals/btn-academic-dark.svg", "assets/portals/btn-academic-light.svg", "Academic Homepage", 'width="258"')}</a> <a href="${portals.interactive.url}">${themedImg("assets/portals/btn-interactive-dark.svg", "assets/portals/btn-interactive-light.svg", "Interactive 3D Keyboard Portfolio", 'width="258"')}</a> <a href="${portals.email.url}">${themedImg("assets/portals/btn-email-dark.svg", "assets/portals/btn-email-light.svg", `Email ${portals.email.address}`, 'width="258"')}</a>
</p>

<p align="center">
  <sub>中文入口：<a href="${portals.academic.zhUrl}">学术主页</a> · <a href="${portals.interactive.zhUrl}">3D 交互主页</a></sub>
</p>

<p align="center">
  ${themedImg("assets/dividers/divider-dark.svg", "assets/dividers/divider-light.svg", "")}
</p>

### About Me

${identity.about}

- **Identity:** ${identity.nameDisplay} (${identity.nameZh})
- **Institution:** ${identity.affiliation} · ${identity.major} · *${identity.period}*

---

### Research Interests

<p align="center">
  ${interestPics}
</p>

<sub>Detailed research outputs and publications are presented on my <a href="${portals.academic.url}">Academic Homepage</a>.</sub>

---

### Featured Projects

<p align="center">
  <a href="${p0.url}">${themedImg("assets/projects/adas-dark.svg", "assets/projects/adas-light.svg", `${p0.title}: ${p0.summary}`, 'width="402"')}</a> <a href="${p1.url}">${themedImg("assets/projects/huishu-dark.svg", "assets/projects/huishu-light.svg", `${p1.title}: ${p1.summary}`, 'width="402"')}</a>
</p>

<p align="center">
  <a href="${p2.url}">${themedImg("assets/projects/polling-dark.svg", "assets/projects/polling-light.svg", `${p2.title}: ${p2.summary}`, 'width="402"')}</a> <a href="${p3.url}">${themedImg("assets/projects/portfolio-dark.svg", "assets/projects/portfolio-light.svg", `${p3.title}: ${p3.summary}`, 'width="402"')}</a>
</p>

<details>
<summary>More Public Repositories</summary>

${moreRows}

</details>

---

### Languages & Tools

<p align="center">
  ${themedImg("assets/stack/tech-stack-dark.svg", "assets/stack/tech-stack-light.svg", "Languages, Systems, AI & Model Deployment, Embedded & Engineering, and AI Workflow Tools", 'width="848"')}
</p>

---

### Selected Honors

${honorsRows}

<sub>${honorsFootnote.replace("Academic Homepage", `<a href="${portals.academic.url}#honors">Academic Homepage</a>`)}</sub>

---

### GitHub Activity

<p align="center">
  ${themedImg(`${dynamicBase}/activity-dark.svg`, `${dynamicBase}/activity-light.svg`, "Public GitHub Activity Summary", 'width="848"')}
</p>

<p align="center">
  ${themedImg(`${dynamicBase}/github-snake-dark.svg`, `${dynamicBase}/github-snake-light.svg`, "GitHub Contribution Snake Animation", 'width="848"')}
</p>

<p align="center">
  ${themedImg("assets/dividers/divider-dark.svg", "assets/dividers/divider-light.svg", "")}
  <br/>
  <sub><em>${footer}</em> · <a href="${portals.academic.url}">Academic</a> · <a href="${portals.interactive.url}">Interactive</a> · <a href="${portals.email.url}">Email</a></sub>
</p>
`;
}

// Generate all dark + light SVGs
for (const mode of ["dark", "light"]) {
  const hero = scheme === "minimal-tech" ? buildHeroMinimal(mode) : buildHeroInteractive(mode);
  writeOut(`assets/banners/hero-${mode}.svg`, hero);

  for (const kind of ["academic", "interactive", "email"]) {
    writeOut(`assets/portals/btn-${kind}-${mode}.svg`, buildPortalButton(scheme, mode, kind));
  }

  profile.researchInterests.forEach((item, idx) => {
    writeOut(`assets/interests/interest-${idx + 1}-${mode}.svg`, buildInterestChipSvg(scheme, mode, item, idx));
  });

  for (const proj of profile.featuredProjects) {
    writeOut(`assets/projects/${proj.id}-${mode}.svg`, buildProjectCard(scheme, mode, proj));
  }

  writeOut(`assets/stack/tech-stack-${mode}.svg`, buildTechStackSvg(scheme, mode));
  writeOut(`assets/dividers/divider-${mode}.svg`, buildDividerSvg(scheme, mode));
}

writeOut("README.md", buildReadme());
console.log(`Generated profile assets & README.md for scheme="${scheme}" (dynamicBase="${dynamicBase}") at ${rootDir}`);
