// Base URL for the food API. Points at the deployed Cloudflare Worker so the
// static build works without the Express dev server. Override with
// VITE_API_BASE_URL for a different environment.
export const API_BASE = (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  'https://dane-explode-api.daneding.workers.dev';

export const apiUrl = (path: string): string =>
  `${API_BASE.replace(/\/$/, '')}${path.startsWith('/') ? path : `/${path}`}`;
