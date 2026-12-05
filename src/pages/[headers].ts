import type { APIRoute } from "astro";
import { projects } from "../lib/content";
export function getStaticPaths() {
  return [{ params: { headers: "_headers" } }];
}
export const GET: APIRoute = async () =>
  new Response(
    [
      "/_astro/*\n  Cache-Control: public, max-age=31536000, immutable",
      "/llms.txt\n  Content-Type: text/plain; charset=utf-8\n  Cache-Control: no-cache",
      ...[
        "/about.md",
        ...(await projects()).map((p) => "/projects/" + p.id + ".md"),
      ].map(
        (path) =>
          path +
          "\n  Content-Type: text/markdown; charset=utf-8\n  Cache-Control: no-cache",
      ),
      ...["/", "/projects/*/", "/404.html"].map(
        (path) => path + "\n  Cache-Control: no-cache",
      ),
    ].join("\n\n"),
  );
