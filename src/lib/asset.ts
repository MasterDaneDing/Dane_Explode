// Resolves a root-relative public path against the Vite base URL so the
// build works both at / and under the GitHub Pages sub-path.
export function asset(p: string): string {
  const base = import.meta.env.BASE_URL || '/';
  const clean = p.replace(/^\//, '');
  return `${base}${clean}`;
}
