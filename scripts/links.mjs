import { readdir, readFile, stat } from "node:fs/promises";
import { resolve, relative, sep } from "node:path";
const root = resolve("dist"),
  base = "http://localhost:4321";
let count = 0;
async function walk(dir) {
  const entries = await readdir(dir, { withFileTypes: true });
  return (
    await Promise.all(
      entries.map((e) =>
        e.isDirectory() ? walk(resolve(dir, e.name)) : resolve(dir, e.name),
      ),
    )
  ).flat();
}
for (const file of await walk(root)) {
  if (!/\.(html|md|txt|xml)$/.test(file)) continue;
  const content = await readFile(file, "utf8"),
    url =
      "/" +
      relative(root, file)
        .split(sep)
        .join("/")
        .replace(/index.html$/, "");
  const origin =
    content.match(/<link rel="canonical" href="([^"]+)"/)?.[1] || base;
  const refs = file.endsWith(".html")
    ? [...content.matchAll(/(?:href|src)="([^"]+)"/g)].map((m) => m[1])
    : [...content.matchAll(/\]\(([^)]+)\)|<loc>([^<]+)<\/loc>/g)].map(
        (m) => m[1] || m[2],
      );
  for (const ref of refs) {
    if (ref.startsWith("data:") || ref.startsWith("mailto:")) continue;
    const target = new URL(ref, new URL(url, origin));
    if (target.origin !== new URL(origin).origin) continue;
    let dest = resolve(root, "." + decodeURIComponent(target.pathname));
    if (target.pathname === "/404/") dest = resolve(root, "404.html");
    const meta = await stat(dest).catch(() => {
      throw Error(url + " links to missing " + ref);
    });
    if (meta.isDirectory()) dest = resolve(dest, "index.html");
    await stat(dest);
    if (target.hash && dest.endsWith(".html")) {
      const targetHtml = await readFile(dest, "utf8");
      if (
        !targetHtml.includes(
          'id="' + decodeURIComponent(target.hash.slice(1)) + '"',
        )
      )
        throw Error(url + " has missing fragment " + ref);
    }
    count++;
  }
}
console.log(count + " internal file and fragment references verified.");
