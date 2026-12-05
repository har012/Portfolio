import type { APIRoute, GetStaticPaths } from "astro";
import type { CollectionEntry } from "astro:content";
import { projects, projectPath, source } from "../../lib/content";
export const getStaticPaths = (async () =>
  (await projects()).map((record) => ({
    params: { slug: record.id },
    props: { record },
  }))) satisfies GetStaticPaths;
export const GET: APIRoute = ({ props, site }) => {
  const record = props.record as CollectionEntry<"projects">,
    evidence = source(record.id);
  return new Response(
    [
      "# " + record.data.title,
      record.data.question,
      "**My role** — " + record.data.role,
      record.body?.trim(),
      "## Evidence",
      "[" + evidence.label + "](" + evidence.url + ")",
      "[Canonical case study](" + new URL(projectPath(record.id), site) + ")",
      "",
    ].join("\n\n"),
    { headers: { "Content-Type": "text/markdown; charset=utf-8" } },
  );
};
