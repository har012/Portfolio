import type { APIRoute } from "astro";
import p from "../data/profile.json";
export const GET: APIRoute = () =>
  new Response(
    [
      "# " + p.name,
      p.headline,
      p.bio,
      "## Background",
      p.timeline
        .map(
          ([time, place, role]) => "- " + time + " · " + place + " · " + role,
        )
        .join("\n"),
      p.interests,
      p.open,
      "[Email](mailto:" +
        p.email +
        ") · [LinkedIn](" +
        p.linkedin +
        ") · [GitHub](" +
        p.github +
        ")",
      "",
    ].join("\n\n"),
    { headers: { "Content-Type": "text/markdown; charset=utf-8" } },
  );
