import { getCollection } from "astro:content";
import evidence from "../data/evidence.json";
export const projects = async () =>
  (await getCollection("projects")).sort((a, b) => a.data.order - b.data.order);
export function source(id: string) {
  const item = (evidence as Record<string, { label: string; url: string }>)[id];
  if (!item || new URL(item.url).protocol !== "https:")
    throw Error("Missing public evidence for " + id);
  return item;
}
export const projectPath = (id: string) => "/projects/" + id + "/";

export function caseSection(body: string | undefined, heading: string) {
  const section = body?.split("## " + heading)[1]?.split("\n## ")[0]?.trim();
  if (!section) throw new Error("Missing case-study section: " + heading);
  return section;
}
