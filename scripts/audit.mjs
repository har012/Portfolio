import { mkdir, writeFile, readdir, readFile } from "node:fs/promises";
import { gzipSync } from "node:zlib";
import lighthouse from "lighthouse";
import { launch } from "chrome-launcher";
import { chromium } from "@playwright/test";
const url = process.env.TEST_URL || "http://localhost:4321/";
const directory = ".dist/audit";
await mkdir(directory, { recursive: true });
const runs = [];
for (let i = 0; i < 3; i++) {
  const chrome = await launch({
    chromePath: chromium.executablePath(),
    chromeFlags: ["--headless=new", "--disable-extensions", "--no-first-run"],
  });
  try {
    const report = await lighthouse(url, {
      port: chrome.port,
      output: "json",
      logLevel: "error",
      onlyCategories: ["performance"],
      formFactor: "mobile",
      throttlingMethod: "simulate",
      disableStorageReset: false,
    });
    const { lhr } = report;
    const audits = lhr.audits;
    const requests = audits["network-requests"].details.items;
    const elements =
      audits["largest-contentful-paint-element"]?.details?.items || [];
    const result = {
      performance: Math.round(lhr.categories.performance.score * 100),
      lcp: audits["largest-contentful-paint"].numericValue,
      cls: audits["cumulative-layout-shift"].numericValue,
      jsBytes: requests
        .filter((r) => r.resourceType === "Script")
        .reduce((s, r) => s + r.transferSize, 0),
      element: elements
        .flatMap((e) => e.items || [e])
        .map((e) => e.node?.selector || e.node?.snippet)
        .filter(Boolean),
      requestCount: requests.length,
    };
    await writeFile(
      directory + "/run-" + (i + 1) + ".json",
      JSON.stringify(lhr),
    );
    runs.push(result);
    console.log(result);
  } finally {
    chrome.kill();
  }
}
const scene = {};
for (const path of await readdir("dist/_astro"))
  if (/^(opening|scene|silhouette|portrait).*\.(js|bin)$/.test(path)) {
    const asset = await readFile("dist/_astro/" + path);
    scene[path] = { bytes: asset.length, gzip: gzipSync(asset).length };
  }
await writeFile(
  directory + "/summary.json",
  JSON.stringify({ url, runs, scene }, null, 2),
);
