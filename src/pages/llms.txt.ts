import type { APIRoute } from "astro";
import p from "../data/profile.json";
import { projects, source } from "../lib/content";
export const GET: APIRoute = async ({ site }) =>
  new Response(
    [
      "# " + p.name,
      p.bio,
      "## Profile",
      "- [About Harshith](" + new URL("/about.md", site) + ")",
      "## Featured projects",
      (await projects())
        .map(
          (r) =>
            "- [" +
            r.data.title +
            "](" +
            new URL("/projects/" + r.id + ".md", site) +
            ") — " +
            r.data.question +
            " [" +
            source(r.id).label +
            "](" +
            source(r.id).url +
            ")",
        )
        .join("\n"),
      "## Contact",
      "[Contact Harshith](" +
        new URL("/#contact", site) +
        ") · [Email](mailto:" +
        p.email +
        ") · [LinkedIn](" +
        p.linkedin +
        ")",
      "",
    ].join("\n\n"),
    { headers: { "Content-Type": "text/plain; charset=utf-8" } },
  );
