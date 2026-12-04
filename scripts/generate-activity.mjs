#!/usr/bin/env node
/**
 * Generate public GitHub activity SVG cards (activity-dark.svg & activity-light.svg).
 * Uses ONLY public GraphQL data (no private repository names, counts, or tokens stored).
 *
 * Usage:
 *   node scripts/generate-activity.mjs --out dist --scheme minimal-tech
 *   node scripts/generate-activity.mjs --input /path/to/public_github_data.json --out assets/generated --scheme interactive-tech
 */
import fs from "node:fs";
import path from "node:path";

const args = Object.fromEntries(
  process.argv.slice(2).map((a) => {
    const [k, v] = a.replace(/^--/, "").split("=");
    return [k, v === undefined ? true : v];
  })
);

const outDir = path.resolve(args.out || "dist");
const scheme = args.scheme || "minimal-tech";
const username = args.user || process.env.GITHUB_REPOSITORY_OWNER || "jyu-wang";

const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace";

async function loadPublicData() {
  if (args.input) {
    return JSON.parse(fs.readFileSync(path.resolve(args.input), "utf8"));
  }
  const token = process.env.GITHUB_TOKEN;
  if (!token) {
    throw new Error("GITHUB_TOKEN is required when --input is not provided.");
  }
  const query = `query($login: String!) {
    user(login: $login) {
      login
      contributionsCollection {
        totalCommitContributions
        totalPullRequestContributions
        totalRepositoryContributions
        contributionCalendar {
          totalContributions
          weeks {
            contributionDays {
              contributionCount
              date
            }
          }
        }
      }
      repositories(privacy: PUBLIC, first: 100) {
        totalCount
        nodes {
          name
          stargazerCount
          forkCount
          primaryLanguage {
            name
          }
        }
      }
    }
  }`;

  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
      "User-Agent": "jyu-wang-profile-generator",
    },
    body: JSON.stringify({ query, variables: { login: username } }),
  });
  if (!res.ok) {
    throw new Error(`GitHub GraphQL error: ${res.status} ${await res.text()}`);
  }
  const json = await res.json();
  if (json.errors) {
    throw new Error(`GitHub GraphQL query error: ${JSON.stringify(json.errors)}`);
  }
  return json;
}

function renderActivitySvg(data, schemeName, mode) {
  const user = data.data.user;
  const cal = user.contributionsCollection.contributionCalendar;
  const publicRepos = user.repositories.totalCount;
  const totalStars = user.repositories.nodes.reduce((acc, r) => acc + (r.stargazerCount || 0), 0);
  const publicContribs = cal.totalContributions;
  const weeklySums = cal.weeks.map((w) =>
    w.contributionDays.reduce((s, d) => s + (d.contributionCount || 0), 0)
  );
  const maxWeek = Math.max(1, ...weeklySums);

  const isDark = mode === "dark";
  const isInt = schemeName === "interactive-tech";

  const c = isDark
    ? {
        bg: isInt ? "#111625" : "#111927",
        bgSub: isInt ? "#171e33" : "#162033",
        border: isInt ? "#252e4a" : "#223049",
        text: "#f8fafc",
        sub: "#94a3b8",
        muted: "#64748b",
        accent: isInt ? "#6bb8ec" : "#38bdf8",
        accent2: isInt ? "#5865f2" : "#3b82f6",
        barBg: isInt ? "#1d2542" : "#1b2840",
      }
    : {
        bg: "#ffffff",
        bgSub: isInt ? "#f4f7fb" : "#f8fafc",
        border: isInt ? "#cbd5e1" : "#dbe4f0",
        text: "#0f172a",
        sub: "#475569",
        muted: "#64748b",
        accent: isInt ? "#0284c7" : "#0284c7",
        accent2: isInt ? "#4f46e5" : "#2563eb",
        barBg: "#e2e8f0",
      };

  // Build 52-week bar + area trendline inside x=366..824, y=48..134 (w=458, h=86)
  const plotX = 368;
  const plotY = 48;
  const plotW = 454;
  const plotH = 78;
  const n = Math.max(1, weeklySums.length);
  const step = plotW / n;

  const bars = weeklySums
    .map((val, i) => {
      const barH = val === 0 ? 3 : Math.max(6, Math.round((val / maxWeek) * (plotH - 8)));
      const bx = (plotX + i * step + 1).toFixed(1);
      const bw = Math.max(3, step - 2.6).toFixed(1);
      const by = plotY + plotH - barH;
      const fill = val === 0 ? c.barBg : val >= maxWeek * 0.6 ? c.accent : c.accent2;
      const op = val === 0 ? "0.65" : "0.9";
      return `<rect x="${bx}" y="${by}" width="${bw}" height="${barH}" rx="1.8" fill="${fill}" opacity="${op}"/>`;
    })
    .join("\n    ");

  const stats = [
    { label: "12m Contribs", val: String(publicContribs), col: c.accent },
    { label: "Public Repos", val: String(publicRepos), col: c.accent2 },
    { label: "Total Stars", val: String(totalStars), col: c.text },
  ];

  const statCards = stats
    .map((s, idx) => {
      const sx = 20 + idx * 108;
      return `<g>
        <rect x="${sx}" y="48" width="100" height="86" rx="10" fill="${c.bgSub}" stroke="${c.border}" stroke-width="1"/>
        <text x="${sx + 14}" y="86" font-family="${MONO}" font-size="24" font-weight="800" fill="${s.col}">${s.val}</text>
        <text x="${sx + 14}" y="110" font-family="${SANS}" font-size="11" font-weight="600" fill="${c.sub}">${s.label}</text>
      </g>`;
    })
    .join("\n  ");

  return `<svg xmlns="http://www.w3.org/2000/svg" width="848" height="168" viewBox="0 0 848 168" role="img" aria-label="Public GitHub Activity Summary">
  <rect x="1" y="1" width="846" height="166" rx="14" fill="${c.bg}" stroke="${c.border}" stroke-width="1.3"/>
  <text x="20" y="30" font-family="${MONO}" font-size="11" font-weight="700" letter-spacing="0.8" fill="${c.accent}">${isInt ? "04 // " : ""}PUBLIC GITHUB ACTIVITY</text>
  <text x="826" y="30" text-anchor="end" font-family="${MONO}" font-size="10.5" fill="${c.muted}">52-WEEK PUBLIC COMMIT RHYTHM (PEAK ${maxWeek}/WK)</text>

  ${statCards}

  <rect x="356" y="48" width="472" height="86" rx="10" fill="${c.bgSub}" stroke="${c.border}" stroke-width="1"/>
  ${bars}

  <text x="20" y="148" font-family="${SANS}" font-size="10.5" fill="${c.muted}">Scope: public repositories &amp; commits only — primary research &amp; hardware co-design code also resides in private repos.</text>
</svg>`;
}

const data = await loadPublicData();
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, "activity-dark.svg"), renderActivitySvg(data, scheme, "dark"), "utf8");
fs.writeFileSync(path.join(outDir, "activity-light.svg"), renderActivitySvg(data, scheme, "light"), "utf8");
console.log(`Generated activity-dark.svg & activity-light.svg in ${outDir} (scheme=${scheme})`);
