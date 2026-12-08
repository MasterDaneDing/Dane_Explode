import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in Settings > Secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

interface VisionFoodResult {
  name: string;
  hkdValue: number;
  fattening: number;
  filling: 'Light' | 'Filling' | 'Rich' | 'Super Fatty';
  visionNote: string;
}

const FOOD_ANALYSIS_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    name: {
      type: Type.STRING,
      description: 'Short catchy dish name in 2 to 4 words, like "Char Siu Rice", "Peppersauce Steak", or "Whale Blubber".',
    },
    hkdValue: {
      type: Type.INTEGER,
      description: 'Hong Kong Dollar (HKD) value of the dish from 15 to 2500. Luxury dishes like steak or giant cake are expensive; plain butter or rice is cheap.',
    },
    fattening: {
      type: Type.INTEGER,
      description: 'Percentage of belly bloat from 5 to 38. Very fatty/buttery/sugary items (butter, whale blubber, giant cake) are 22-38; lean/protein/balanced items (steak, rice) are 6-16.',
    },
    filling: {
      type: Type.STRING,
      description: 'One of: "Light", "Filling", "Rich", "Super Fatty".',
    },
    visionNote: {
      type: Type.STRING,
      description: 'One brief playful sentence describing what is visible in the food photo.',
    },
  },
  required: ['name', 'hkdValue', 'fattening', 'filling', 'visionNote'],
};

async function analyzeFoodImageWithGemini(
  base64Data: string,
  mimeType: string,
  hint?: string,
): Promise<VisionFoodResult> {
  const ai = getAiClient();
  const promptText =
    `Look at this food image and label it for an arcade feeding game set in Hong Kong. ` +
    `Identify the exact dish clearly (e.g. "Char Siu Rice", "Peppersauce Steak", "Bowl of Butter", "Whale Blubber"). ` +
    `Estimate its realistic Hong Kong restaurant price in HKD (15 to 2500), how fattening/bloating it is (5% to 38% where fatty/oily/butter/blubber items are much higher than lean protein or rice), ` +
    `and classify its filling level as one of: "Light", "Filling", "Rich", "Super Fatty".` +
    (hint ? ` Context clue: ${hint}` : '');

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [
        {
          inlineData: {
            mimeType,
            data: base64Data,
          },
        },
        { text: promptText },
      ],
    },
    config: {
      responseMimeType: 'application/json',
      responseSchema: FOOD_ANALYSIS_SCHEMA,
    },
  });

  const rawText = (response.text ?? '').trim();
  if (!rawText) {
    throw new Error('Gemini returned an empty food analysis.');
  }

  const parsed = JSON.parse(rawText) as Partial<VisionFoodResult>;
  const validFilling: Array<VisionFoodResult['filling']> = [
    'Light',
    'Filling',
    'Rich',
    'Super Fatty',
  ];
  const filling = validFilling.includes(parsed.filling as VisionFoodResult['filling'])
    ? (parsed.filling as VisionFoodResult['filling'])
    : 'Filling';

  return {
    name: String(parsed.name || 'Mystery Dish').slice(0, 36),
    hkdValue: Math.min(3000, Math.max(10, Math.round(Number(parsed.hkdValue) || 60))),
    fattening: Math.min(40, Math.max(5, Math.round(Number(parsed.fattening) || 14))),
    filling,
    visionNote: String(parsed.visionNote || 'Freshly scanned dish ready for Mr. Dane 2.0.').slice(0, 140),
  };
}

const DEFAULT_FOOD_QUERIES = [
  'Char siu rice',
  'Peppercorn steak',
  'Butter dish',
  'Muktuk whale blubber',
  'Hong Kong pineapple bun',
  'Siu mai dim sum',
  'Roast goose Hong Kong',
  'Egg tart Hong Kong',
  'Double cheeseburger',
  'Chocolate layer cake',
  'Tonkotsu ramen',
  'Crispy pork belly',
];

interface WikimediaSearchItem {
  title?: string;
  imageinfo?: Array<{
    thumburl?: string;
    url?: string;
    mime?: string;
    descriptionurl?: string;
  }>;
}

async function fetchWikimediaFoodImages(query: string, limit = 3): Promise<Array<{
  base64: string;
  mimeType: string;
  dataUrl: string;
  sourceUrl: string;
  titleHint: string;
}>> {
  const searchUrl = new URL('https://commons.wikimedia.org/w/api.php');
  searchUrl.searchParams.set('action', 'query');
  searchUrl.searchParams.set('format', 'json');
  searchUrl.searchParams.set('generator', 'search');
  searchUrl.searchParams.set('gsrnamespace', '6');
  searchUrl.searchParams.set('gsrsearch', `${query} filetype:bitmap`);
  searchUrl.searchParams.set('gsrlimit', String(Math.max(limit * 2, 6)));
  searchUrl.searchParams.set('prop', 'imageinfo');
  searchUrl.searchParams.set('iiprop', 'url|mime');
  searchUrl.searchParams.set('iiurlwidth', '640');

  const res = await fetch(searchUrl.toString(), {
    headers: {
      'User-Agent': 'MrDaneGame/2.0 (Educational Game; contact@example.com)',
    },
    signal: AbortSignal.timeout(8000),
  });

  if (!res.ok) {
    throw new Error(`Image search responded with status ${res.status}`);
  }

  const data = (await res.json()) as {
    query?: { pages?: Record<string, WikimediaSearchItem> };
  };
  const pages = Object.values(data.query?.pages ?? {});
  const results: Array<{
    base64: string;
    mimeType: string;
    dataUrl: string;
    sourceUrl: string;
    titleHint: string;
  }> = [];

  for (const page of pages) {
    if (results.length >= limit) break;
    const info = page.imageinfo?.[0];
    const imageUrl = info?.thumburl || info?.url;
    const mime = info?.mime || 'image/jpeg';
    if (!imageUrl || !mime.startsWith('image/') || mime.includes('svg') || mime.includes('tiff')) {
      continue;
    }

    try {
      const imgRes = await fetch(imageUrl, {
        headers: {
          'User-Agent': 'MrDaneGame/2.0 (Educational Game; contact@example.com)',
        },
        signal: AbortSignal.timeout(7000),
      });
      if (!imgRes.ok) continue;
      const contentType = imgRes.headers.get('content-type') || mime;
      if (!contentType.startsWith('image/')) continue;

      const arrayBuf = await imgRes.arrayBuffer();
      if (arrayBuf.byteLength < 2000 || arrayBuf.byteLength > 4_000_000) continue;

      const base64 = Buffer.from(arrayBuf).toString('base64');
      results.push({
        base64,
        mimeType: contentType.split(';')[0],
        dataUrl: `data:${contentType.split(';')[0]};base64,${base64}`,
        sourceUrl: info?.descriptionurl || imageUrl,
        titleHint: (page.title || '').replace(/^File:/i, '').replace(/\.[a-z0-9]+$/i, ''),
      });
    } catch {
      // Skip individual failed image download
    }
  }

  return results;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY),
    });
  });

  app.post('/api/food/analyze-image', async (req, res) => {
    try {
      const { imageBase64, mimeType, hint } = req.body as {
        imageBase64?: string;
        mimeType?: string;
        hint?: string;
      };

      if (!imageBase64 || typeof imageBase64 !== 'string') {
        res.status(400).json({ error: 'Please provide an image to analyze.' });
        return;
      }

      const cleanBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;
      const cleanMime = typeof mimeType === 'string' && mimeType.startsWith('image/')
        ? mimeType
        : 'image/jpeg';

      const analysis = await analyzeFoodImageWithGemini(cleanBase64, cleanMime, hint);
      res.json({ dish: analysis });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to analyze food image.';
      console.error('Food vision error:', message);
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/food/web-discover', async (req, res) => {
    try {
      const { query, count } = req.body as { query?: string; count?: number };
      const targetCount = Math.min(3, Math.max(1, Number(count) || 3));

      const queries = query && query.trim()
        ? [query.trim()]
        : [...DEFAULT_FOOD_QUERIES]
            .sort(() => Math.random() - 0.5)
            .slice(0, targetCount);

      const fetchedImages: Array<{
        base64: string;
        mimeType: string;
        dataUrl: string;
        sourceUrl: string;
        titleHint: string;
      }> = [];

      for (const q of queries) {
        const needed = query && query.trim() ? targetCount : 1;
        const imgs = await fetchWikimediaFoodImages(q, needed);
        fetchedImages.push(...imgs);
        if (fetchedImages.length >= targetCount) break;
      }

      if (fetchedImages.length === 0) {
        res.status(502).json({
          error: 'Could not reach external Wikimedia food images right now. Try uploading a local food photo to test Gemini Vision!',
        });
        return;
      }

      const analyzedDishes = await Promise.all(
        fetchedImages.slice(0, targetCount).map(async (img, idx) => {
          const analysis = await analyzeFoodImageWithGemini(
            img.base64,
            img.mimeType,
            img.titleHint,
          );
          return {
            id: `web-${Date.now()}-${idx}`,
            imageUrl: img.dataUrl,
            sourceUrl: img.sourceUrl,
            sourceType: 'web-vision' as const,
            ...analysis,
          };
        }),
      );

      res.json({ dishes: analyzedDishes });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to fetch and label web food images.';
      console.error('Web food discover error:', message);
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Mr. Dane 2.0 server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
