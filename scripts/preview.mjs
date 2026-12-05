// Local production preview with Cloudflare Pages' generated header rules.
import { createServer } from "node:http";
import { readFile, stat } from "node:fs/promises";
import { extname, resolve, sep } from "node:path";
import { gzipSync } from "node:zlib";
const root = resolve("dist");
const headers = await readFile(resolve(root, "_headers"), "utf8");
const rules = headers
  .trim()
  .split(/\r?\n\s*\r?\n/)
  .map((block) => {
    const [path, ...rows] = block.split(/\r?\n/);
    const escaped = path
      .split("*")
      .map((s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
      .join(".*");
    return {
      match: new RegExp("^" + escaped + "$"),
      values: Object.fromEntries(
        rows.map((row) => {
          const i = row.indexOf(":");
          return [row.slice(0, i).trim(), row.slice(i + 1).trim()];
        }),
      ),
    };
  });
const mime = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".svg": "image/svg+xml",
  ".xml": "application/xml",
  ".txt": "text/plain",
  ".woff2": "font/woff2",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".md": "text/markdown; charset=utf-8",
};
const port = Number(process.env.PORT || 4321);
createServer(async (req, res) => {
  try {
    const path = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    let file = resolve(root, "." + path);
    if (
      (file !== root && !file.startsWith(root + sep)) ||
      path === "/_headers"
    ) {
      res.writeHead(404);
      return res.end();
    }
    let status = 200;
    try {
      if ((await stat(file)).isDirectory()) file = resolve(file, "index.html");
      await stat(file);
    } catch {
      file = resolve(root, "404.html");
      status = 404;
    }
    let body = await readFile(file);
    const type = mime[extname(file)] || "application/octet-stream";
    res.setHeader("Content-Type", type);
    for (const rule of rules)
      if (rule.match.test(path))
        for (const [k, v] of Object.entries(rule.values)) res.setHeader(k, v);
    if (
      body.length > 512 &&
      /text|xml|javascript/.test(type) &&
      /gzip/.test(req.headers["accept-encoding"] || "")
    ) {
      body = gzipSync(body);
      res.setHeader("Content-Encoding", "gzip");
      res.setHeader("Vary", "Accept-Encoding");
    }
    res.writeHead(status, { "Content-Length": body.length });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    res.writeHead(400);
    res.end();
  }
}).listen(port, "127.0.0.1", () =>
  console.log("Portfolio at http://localhost:" + port),
);
