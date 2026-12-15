// Forwards Gemini API calls to Google, forced onto non-HK colos where Gemini is supported.
const ALLOWED = 'generativelanguage.googleapis.com';
export default {
  async fetch(req) {
    const u = new URL(req.url);
    const target = `https://${ALLOWED}${u.pathname}${u.search}`;
    const res = await fetch(target, {
      method: req.method,
      headers: { 'Content-Type': 'application/json' },
      body: req.method === 'GET' || req.method === 'HEAD' ? undefined : await req.arrayBuffer(),
    });
    return new Response(res.body, {
      status: res.status,
      headers: { 'Content-Type': res.headers.get('content-type') || 'application/json', 'Access-Control-Allow-Origin': '*' },
    });
  },
};
