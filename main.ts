#!/usr/bin/env node
/**
 * Valdoria in Numbers — build script (entrypoint).
 *
 * Node 22+ (type stripping). No dependencies, no network, no wall-clock
 * input: running `node main.ts` twice produces byte-identical output.
 *
 * What it does:
 *  1. Holds the single source of truth for the site's figures (fictional
 *     demonstration data for the invented Republic of Valdoria).
 *  2. Generates app/data.js from that dataset.
 *  3. Validates app/: every referenced file exists under app/, no external
 *     URL is referenced anywhere, and the competition's size caps hold.
 *  4. Prints a deterministic build summary (file list, sizes, sha256).
 *
 * The site itself is plain static files: app/index.html + app/styles.css +
 * app/app.js + the generated app/data.js. Open app/index.html in any
 * browser; there is no build step and no server needed.
 */

import { createHash } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  statSync,
  writeFileSync,
} from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = dirname(fileURLToPath(import.meta.url));
const APP_DIR = join(ROOT, "app");
const DATA_JS = join(APP_DIR, "data.js");

// ---------------------------------------------------------------------------
// Dataset — fictional demonstration figures for the Republic of Valdoria.
// Plausible magnitudes for a mid-sized country; invented, not copied from
// any real statistical office. The footer of every page says so.
// ---------------------------------------------------------------------------

const YEARS: number[] = [
  2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024, 2025,
];

const SERIES = {
  // millions of people, end of year
  population: [7.82, 7.88, 7.95, 8.03, 8.12, 8.18, 8.24, 8.29, 8.35, 8.41, 8.47],
  // USD billions, nominal
  gdp: [212, 221, 233, 248, 268, 259, 281, 298, 312, 327, 342],
  // USD per person
  gdpPerCapita: [27110, 28050, 29310, 30880, 33000, 31660, 34100, 35940, 37360, 38880, 40380],
  // percent of labour force
  unemployment: [7.9, 7.4, 6.9, 6.5, 6.1, 7.8, 6.9, 6.2, 5.7, 5.2, 4.9],
  // consumer prices, annual percent change
  inflation: [0.4, 1.1, 1.9, 2.2, 1.8, 0.6, 2.9, 5.4, 3.1, 2.6, 2.4],
  // years at birth
  lifeExpectancy: [78.1, 78.3, 78.5, 78.7, 78.9, 78.6, 79.0, 79.2, 79.4, 79.6, 79.8],
  // years
  medianAge: [40.1, 40.4, 40.7, 41.0, 41.2, 41.5, 41.8, 42.0, 42.2, 42.4, 42.6],
  // USD billions, nominal
  exports: [86, 91, 99, 108, 117, 104, 122, 134, 141, 148, 156],
  imports: [79, 84, 91, 99, 107, 96, 112, 124, 129, 135, 142],
  // percent of GDP
  healthSpending: [8.4, 8.5, 8.6, 8.8, 9.0, 9.8, 9.9, 9.8, 9.7, 9.6, 9.6],
  // per 1,000 live births
  infantMortality: [4.4, 4.2, 4.0, 3.9, 3.7, 3.8, 3.6, 3.4, 3.3, 3.2, 3.1],
  // percent of GDP
  educationSpending: [4.6, 4.7, 4.8, 4.9, 5.0, 5.2, 5.3, 5.4, 5.4, 5.5, 5.5],
} as const;

const AGE_GROUPS_2025 = [
  { group: "0–14", millions: 1.29 },
  { group: "15–24", millions: 1.0 },
  { group: "25–34", millions: 1.13 },
  { group: "35–44", millions: 1.15 },
  { group: "45–54", millions: 1.13 },
  { group: "55–64", millions: 1.13 },
  { group: "65–74", millions: 0.83 },
  { group: "75+", millions: 0.81 },
];

const REGIONS = [
  { name: "Aldermere", capital: true, population: 2180000, area: 1240, gdpPerCapita: 51200, growth: 1.1 },
  { name: "Northvale", capital: false, population: 1380000, area: 18200, gdpPerCapita: 38900, growth: 0.8 },
  { name: "Eastmarch", capital: false, population: 1210000, area: 14800, gdpPerCapita: 35400, growth: 0.9 },
  { name: "Southport", capital: false, population: 1080000, area: 6300, gdpPerCapita: 42100, growth: 1.2 },
  { name: "Westfield", capital: false, population: 940000, area: 12900, gdpPerCapita: 33600, growth: 0.6 },
  { name: "Highland", capital: false, population: 680000, area: 21400, gdpPerCapita: 29800, growth: 0.4 },
  { name: "Lakeshire", capital: false, population: 570000, area: 9700, gdpPerCapita: 31200, growth: 0.7 },
  { name: "Coastline", capital: false, population: 430000, area: 5400, gdpPerCapita: 37800, growth: 1.0 },
];

const GDP_SECTORS_2025 = [
  { sector: "Services", share: 68.4 },
  { sector: "Industry", share: 19.8 },
  { sector: "Construction", share: 4.3 },
  { sector: "Energy & mining", share: 4.3 },
  { sector: "Agriculture", share: 3.2 },
];

// Thousands of people employed, 2025. Sums to 4,330 thousand.
const EMPLOYMENT_2025 = [
  { sector: "Services", thousands: 2910 },
  { sector: "Industry", thousands: 760 },
  { sector: "Public administration", thousands: 310 },
  { sector: "Construction", thousands: 205 },
  { sector: "Agriculture", thousands: 145 },
];

const EDUCATION_2025 = {
  primaryEnrollment: 99.2,
  secondaryEnrollment: 96.8,
  tertiaryEnrollment: 61.5,
  literacy: 99.1,
  pupilsPerTeacherPrimary: 14.2,
  graduatesByField: [
    { field: "Business & law", graduates: 18400 },
    { field: "Engineering", graduates: 15200 },
    { field: "Health & welfare", graduates: 12800 },
    { field: "Natural sciences", graduates: 9600 },
    { field: "Education", graduates: 8100 },
    { field: "Arts & humanities", graduates: 7400 },
  ],
};

const HEALTH_2025 = {
  hospitalBedsPer1000: 5.8,
  doctorsPer1000: 3.9,
  nursesPer1000: 9.4,
  healthSpendingPctGdp: 9.6,
  infantMortality: 3.1,
  lifeExpectancy: 79.8,
  smokersPct: 16.2,
  obesityPct: 21.7,
};

const META = {
  country: "Republic of Valdoria",
  shortName: "Valdoria",
  capital: "Aldermere",
  currency: "US dollar (figures in USD)",
  office: "National Statistics Office of Valdoria",
  officeShort: "NSOV",
  latestYear: 2025,
  firstYear: 2015,
  yearSelector: [2019, 2020, 2021, 2022, 2023, 2024, 2025],
};

const DATASET = {
  meta: META,
  years: YEARS,
  series: SERIES,
  ageGroups2025: AGE_GROUPS_2025,
  regions: REGIONS,
  gdpSectors2025: GDP_SECTORS_2025,
  employment2025: EMPLOYMENT_2025,
  education2025: EDUCATION_2025,
  health2025: HEALTH_2025,
};

// ---------------------------------------------------------------------------
// Generation
// ---------------------------------------------------------------------------

function generateDataJs(): string {
  const body = JSON.stringify(DATASET, null, 2);
  return (
    "// Generated by main.ts — do not edit by hand.\n" +
    "// Fictional demonstration data for the Republic of Valdoria.\n" +
    "const VALDORIA_DATA = " +
    body +
    ";\n"
  );
}

// ---------------------------------------------------------------------------
// Validation
// ---------------------------------------------------------------------------

const MAX_APP_BYTES = 16 * 1024 * 1024;
const MAX_INDEX_BYTES = 1024 * 1024;
const MAX_FILES = 993;

function sha256Hex(buf: Buffer): string {
  return createHash("sha256").update(buf).digest("hex");
}

function walkFiles(dir: string, out: string[]): void {
  for (const name of readdirSync(dir).sort()) {
    const p = join(dir, name);
    const st = statSync(p);
    if (st.isDirectory()) walkFiles(p, out);
    else if (st.isFile()) out.push(p);
  }
}

function validate(): { files: { rel: string; bytes: number; sha: string }[]; totalBytes: number } {
  const errors: string[] = [];
  if (!existsSync(APP_DIR)) errors.push("app/ directory is missing");
  const indexHtml = join(APP_DIR, "index.html");
  if (!existsSync(indexHtml)) errors.push("app/index.html is missing");

  const files: string[] = [];
  if (existsSync(APP_DIR)) walkFiles(APP_DIR, files);
  files.sort();

  if (files.length > MAX_FILES) {
    errors.push(`app/ holds ${files.length} files, over the cap of ${MAX_FILES}`);
  }

  let totalBytes = 0;
  const infos: { rel: string; bytes: number; sha: string }[] = [];
  const externalUrl = /(?:https?:)?\/\//;
  for (const f of files) {
    const buf = readFileSync(f);
    totalBytes += buf.length;
    const rel = relative(APP_DIR, f);
    infos.push({ rel, bytes: buf.length, sha: sha256Hex(buf) });
    if (rel === "index.html" && buf.length > MAX_INDEX_BYTES) {
      errors.push(`app/index.html is ${buf.length} bytes, over the 1 MiB cap`);
    }
    // No external references: no http(s):// or protocol-relative // URLs
    // anywhere in app/ (charts are inline SVG strings, no xmlns needed).
    if (/\.(html|css|js)$/.test(f)) {
      const text = buf.toString("utf8");
      const hit = text.match(/https?:\/\/[^\s"'<>]+/);
      if (hit) errors.push(`${rel} references external URL ${hit[0]}`);
      const protoRel = text.match(/(?:src|href)\s*=\s*["']\/\//);
      if (protoRel) errors.push(`${rel} uses a protocol-relative URL`);
    }
  }
  if (totalBytes > MAX_APP_BYTES) {
    errors.push(`app/ totals ${totalBytes} bytes, over the 16 MiB cap`);
  }

  // Every src/href in index.html must resolve to a file inside app/.
  if (existsSync(indexHtml)) {
    const html = readFileSync(indexHtml, "utf8");
    const refs = [...html.matchAll(/(?:src|href)\s*=\s*["']([^"']+)["']/g)]
      .map((m) => m[1])
      .filter((r) => !r.startsWith("#") && !r.startsWith("data:"));
    for (const r of refs) {
      const target = resolve(APP_DIR, r.split("#")[0].split("?")[0]);
      if (!target.startsWith(APP_DIR + "/") && target !== APP_DIR) {
        errors.push(`index.html references ${r}, which escapes app/`);
      } else if (!existsSync(target)) {
        errors.push(`index.html references ${r}, which does not exist`);
      }
    }
    // Hash routes used by the nav must exist as sections in the page.
    const routes = [...html.matchAll(/href="#\/([a-z]+)"/g)].map((m) => m[1]);
    for (const r of routes) {
      if (!html.includes(`data-route="${r}"`) && r !== "") {
        errors.push(`nav route #/${r} has no matching data-route section`);
      }
    }
  }

  // Dataset sanity: series lengths match the year list; regions sum sensibly.
  for (const [key, arr] of Object.entries(SERIES)) {
    if (arr.length !== YEARS.length) {
      errors.push(`series ${key} has ${arr.length} values for ${YEARS.length} years`);
    }
  }
  const regionPop = REGIONS.reduce((s, r) => s + r.population, 0);
  const pop2025 = SERIES.population[SERIES.population.length - 1] * 1_000_000;
  if (Math.abs(regionPop - pop2025) > 5000) {
    errors.push(`regions sum to ${regionPop} but 2025 population is ${pop2025}`);
  }
  const sectorSum = GDP_SECTORS_2025.reduce((s, x) => s + x.share, 0);
  if (Math.abs(sectorSum - 100) > 0.01) {
    errors.push(`GDP sector shares sum to ${sectorSum}, not 100`);
  }
  const ageSum = AGE_GROUPS_2025.reduce((s, x) => s + x.millions, 0);
  if (Math.abs(ageSum - SERIES.population[SERIES.population.length - 1]) > 0.01) {
    errors.push(`age groups sum to ${ageSum}m but 2025 population is ${pop2025 / 1e6}m`);
  }

  if (errors.length > 0) {
    for (const e of errors) console.error(`ERROR: ${e}`);
    process.exitCode = 1;
  }
  return { files: infos, totalBytes };
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

function main(): void {
  mkdirSync(APP_DIR, { recursive: true });
  const dataJs = generateDataJs();
  const before = existsSync(DATA_JS) ? readFileSync(DATA_JS, "utf8") : null;
  if (before !== dataJs) writeFileSync(DATA_JS, dataJs, "utf8");

  const { files, totalBytes } = validate();

  console.log("Valdoria in Numbers — build summary");
  console.log(`app files: ${files.length}`);
  for (const f of files) {
    console.log(`  ${f.rel}  ${f.bytes} bytes  sha256:${f.sha.slice(0, 16)}`);
  }
  console.log(`app total: ${totalBytes} bytes`);
  console.log(
    `dataset: ${YEARS.length} years (${YEARS[0]}–${YEARS[YEARS.length - 1]}), ` +
      `${Object.keys(SERIES).length} series, ${REGIONS.length} regions`,
  );
  console.log(process.exitCode ? "build: FAILED (see errors above)" : "build: OK");
}

main();
