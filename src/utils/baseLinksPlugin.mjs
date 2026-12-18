import { defineHastPlugin } from "satteri";

import { BASE_PATH } from "../../site.config.mjs";

const base = BASE_PATH.replace(/\/+$/, "");

const prefix = (value) => {
  if (typeof value !== "string" || !value.startsWith("/") || value.startsWith("//")) return value;
  if (value.startsWith("/src/")) return value;
  if (value === base || value.startsWith(`${base}/`)) return value;

  return `${base}${value}`;
};

/** Markdown links and images ship root-relative; prefix them with the deployment base. */
export const baseLinksPlugin = defineHastPlugin({
  name: "base-links",
  element: {
    filter: ["a", "img"],
    visit(node, ctx) {
      const properties = node.properties ?? {};
      const href = properties.href;
      const src = properties.src;

      if (typeof href === "string") {
        const next = prefix(href);

        if (next !== href) ctx.setProperty(node, "href", next);
      }

      if (typeof src === "string") {
        const next = prefix(src);

        if (next !== src) ctx.setProperty(node, "src", next);
      }
    },
  },
});
