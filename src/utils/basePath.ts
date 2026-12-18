const normalizeBase = (value: string) => {
  const trimmed = value.replace(/^\/+|\/+$/g, "");

  return trimmed ? `/${trimmed}` : "";
};

/** Adds the configured deployment base to a root-relative path, once. */
export function withBase(path = "/"): string {
  const base = normalizeBase(import.meta.env.BASE_URL ?? "/");

  if (!path || path === "/") return base ? `${base}/` : "/";
  if (!path.startsWith("/") || path.startsWith("//")) return path;
  if (!base || path === base || path.startsWith(`${base}/`)) return path;

  return `${base}${path}`;
}
