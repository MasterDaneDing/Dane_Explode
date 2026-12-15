// Cloudflare Worker port of the Dane_Explode Gemini API (health, analyze-image, web-discover).
const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
};
const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', ...CORS },
  });

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    name: { type: 'STRING' },
    hkdValue: { type: 'INTEGER' },
    fattening: { type: 'INTEGER' },
    filling: { type: 'STRING' },
    visionNote: { type: 'STRING' },
  },
  required: ['name', 'hkdValue', 'fattening', 'filling', 'visionNote'],
};

const PROMPT =
  'Look at this food image and label it for an arcade feeding game set in Hong Kong. ' +
  'Identify the exact dish clearly. Estimate its realistic Hong Kong price in HKD (15 to 2500), ' +
  'how fattening it is (5 to 38, fatty items higher), and classify filling as Light, Filling, Rich or Super Fatty. ' +
  'visionNote: one brief playful sentence describing the photo. ' +
  'If you recognise the same dish family as another result, name it distinctly ' +
  '(e.g. Salmon Nigiri, not another Sushi).';

async function analyze(env, base64, mime, hint) {
  const res = await env.GEMINI_PROXY.fetch(
    `https://gemini/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${env.GEMINI_API_KEY}`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { inline_data: { mime_type: mime, data: base64 } },
              { text: hint ? `${PROMPT} Context clue: ${hint}` : PROMPT },
            ],
          },
        ],
        generationConfig: { responseMimeType: 'application/json', responseSchema: SCHEMA },
      }),
    },
  );
  if (!res.ok) throw new Error(`Gemini ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const data = await res.json();
  const raw = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();
  if (!raw) throw new Error('Gemini returned an empty analysis.');
  const p = JSON.parse(raw);
  return {
    name: String(p.name || 'Mystery Dish').slice(0, 36),
    hkdValue: Math.min(3000, Math.max(10, Math.round(Number(p.hkdValue) || 60))),
    fattening: Math.min(40, Math.max(5, Math.round(Number(p.fattening) || 14))),
    filling: ['Light', 'Filling', 'Rich', 'Super Fatty'].includes(p.filling) ? p.filling : 'Filling',
    visionNote: String(p.visionNote || 'Freshly scanned dish ready for Mr. Dane 2.0.').slice(0, 140),
  };
}

const QUERIES = ['Char siu rice','Peppercorn steak','Butter dish','Muktuk whale blubber','Hong Kong pineapple bun','Siu mai dim sum','Roast goose Hong Kong','Egg tart Hong Kong','Double cheeseburger','Chocolate layer cake','Tonkotsu ramen','Crispy pork belly'];

const STOP = new Set(['assorted','platter','set','dish','with','and','the','style','fresh','plate','bowl','slice','sliced','served','hot']);
const norm = (n) => String(n).toLowerCase().replace(/[^a-z ]/g, ' ').split(/\s+/).filter(w => w.length > 3 && !STOP.has(w));
// Treat two dishes as the same when they share most of their meaningful words
// (Jaccard), so 'Assorted Sushi Platter' and 'Assorted Sushi Set' collapse.
const tooSimilar = (a, b) => { const x = norm(a), y = norm(b); if (!x.length || !y.length) return false;
  const ySet = new Set(y); const shared = x.filter(w => ySet.has(w)).length;
  return shared / Math.max(x.length, y.length) >= 0.5; };

async function fetchFood(query, limit) {
  const u = new URL('https://commons.wikimedia.org/w/api.php');
  u.search = new URLSearchParams({ action:'query', format:'json', generator:'search', gsrnamespace:'6', gsrsearch:`${query} filetype:bitmap`, gsrlimit:String(Math.max(limit*2,6)), prop:'imageinfo', iiprop:'url|mime', iiurlwidth:'640' });
  const res = await fetch(u, { headers: { 'User-Agent': 'MrDaneGame/2.0' }, signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`Image search ${res.status}`);
  const data = await res.json();
  const out = [];
  for (const page of Object.values(data?.query?.pages ?? {})) {
    if (out.length >= limit) break;
    const info = page.imageinfo?.[0];
    const imgUrl = info?.thumburl || info?.url;
    const mime = info?.mime || 'image/jpeg';
    if (!imgUrl || !mime.startsWith('image/') || mime.includes('svg') || mime.includes('tiff')) continue;
    try {
      const r = await fetch(imgUrl, { headers: { 'User-Agent': 'MrDaneGame/2.0' }, signal: AbortSignal.timeout(7000) });
      if (!r.ok) continue;
      const ct = (r.headers.get('content-type') || mime).split(';')[0];
      if (!ct.startsWith('image/')) continue;
      const buf = await r.arrayBuffer();
      if (buf.byteLength < 2000 || buf.byteLength > 4000000) continue;
      let bin = ''; const bytes = new Uint8Array(buf);
      for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      const b64 = btoa(bin);
      out.push({ base64: b64, mimeType: ct, dataUrl: `data:${ct};base64,${b64}`, sourceUrl: info?.descriptionurl || imgUrl, titleHint: (page.title || '').replace(/^File:/i,'').replace(/\.[a-z0-9]+$/i,'') });
    } catch {}
  }
  return out;
}

export default {
  async fetch(req, env) {
    const { pathname } = new URL(req.url);
    if (req.method === 'OPTIONS') return new Response(null, { headers: CORS });
    try {
      if (pathname === '/api/health') return json({ ok: true, hasGeminiKey: Boolean(env.GEMINI_API_KEY) });
      if (pathname === '/api/food/analyze-image' && req.method === 'POST') {
        const { imageBase64, mimeType, hint } = await req.json();
        if (!imageBase64) return json({ error: 'Please provide an image to analyze.' }, 400);
        const clean = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        const mime = typeof mimeType === 'string' && mimeType.startsWith('image/') ? mimeType : 'image/jpeg';
        return json({ dish: await analyze(env, clean, mime, hint) });
      }
      if (pathname === '/api/food/web-discover' && req.method === 'POST') {
        const { query, count } = await req.json();
        const target = Math.min(3, Math.max(1, Number(count) || 3));
        const want = target === 1 ? 1 : Math.min(8, target * 3);
        const qs = query?.trim() ? [query.trim()] : [...QUERIES].sort(() => Math.random() - 0.5).slice(0, target);
        const imgs = [];
        for (const q of qs) { imgs.push(...await fetchFood(q, query?.trim() ? want : 1)); if (imgs.length >= want) break; }
        if (!imgs.length) return json({ error: 'Could not reach external Wikimedia food images right now.' }, 502);
        const analysed = await Promise.all(imgs.slice(0, want).map(async (img, i) => ({
          id: `web-${Date.now()}-${i}`, imageUrl: img.dataUrl, sourceUrl: img.sourceUrl, sourceType: 'web-vision', ...(await analyze(env, img.base64, img.mimeType, img.titleHint)),
        })));
        const dishes = [];
        for (const d of analysed) { if (dishes.length >= target) break; if (!dishes.some(k => tooSimilar(k.name, d.name))) dishes.push(d); }
        return json({ dishes });
      }
      return json({ error: 'Not found' }, 404);
    } catch (e) {
      return json({ error: e instanceof Error ? e.message : 'Server error' }, 500);
    }
  },
};
