/** Resolve a site-relative path under the configured hosting directory. */
export function sitePath(path: string) {
  const base = import.meta.env.BASE_URL.replace(/\/$/, '');
  return path.startsWith('/') && !path.startsWith('//') ? base + path : path;
}
