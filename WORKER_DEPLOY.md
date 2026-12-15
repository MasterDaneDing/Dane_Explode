# Dane_Explode API — Cloudflare Worker deployment

Deployed:
- https://dane-explode-api.daneding.workers.dev (main API)
- https://dane-gemini-proxy.daneding.workers.dev (Gemini egress proxy, pinned `aws:us-east-1`)

## Why the proxy
Gemini API is geo-blocked from Hong Kong. The main Worker's subrequests leave from HKG and get
`FAILED_PRECONDITION: User location is not supported`. The proxy Worker is pinned with
`[placement] mode="targeted" region="aws:us-east-1"` so its egress is US. The main Worker reaches
it through a **service binding** (`GEMINI_PROXY`) because worker-to-worker over its public hostname
returned error 1042.

## Endpoints (all CORS `*`)
- `GET /api/health` → `{ok, hasGeminiKey}`
- `POST /api/food/analyze-image` `{imageBase64, mimeType, hint?}` → `{dish}`
- `POST /api/food/web-discover` `{query?, count?}` → `{dishes[]}`

Model: `gemini-3.5-flash-lite` (2.5-flash is retired for new keys).

## Deploy
```
export CLOUDFLARE_API_TOKEN=...
cd worker && npx wrangler deploy          # main
cd ../worker-proxy && npx wrangler deploy # proxy
```

## Gotchas hit
- Fresh CF account: `worker.dev` subdomain must be registered first
  (`PUT /accounts/<id>/workers/subdomain {"subdomain":...}`) or deploy fails.
- TLS handshake to `*.workers.dev` fails from this HK box; plain HTTP works, use `-4`/http when testing here.
- Secret `GEMINI_API_KEY` set via `wrangler secret put`.
