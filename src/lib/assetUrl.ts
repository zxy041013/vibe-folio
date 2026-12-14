/**
 * Resolves public asset paths cleanly for both root deploys (`/`)
 * and GitHub Pages subpath deploys (e.g. `/vibe-folio/`).
 */
export function assetUrl(path: string): string {
  if (!path || /^https?:\/\//i.test(path) || path.startsWith('data:') || path.startsWith('blob:')) {
    return path;
  }
  const base = import.meta.env.BASE_URL || '/';
  return `${base.replace(/\/$/, '')}/${path.replace(/^\//, '')}`;
}
