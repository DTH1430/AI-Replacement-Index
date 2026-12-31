import express from 'express';
import { buildAnalysis, isAssessment, MAX_TEXT, tones } from '../src/lib/analysis.ts';

type Analyzer = (text: string) => Promise<unknown>;

export function createApi(analyze?: Analyzer) {
  const api = express();
  api.disable('x-powered-by');
  const requests = new Map<string, { count: number; expires: number }>();
  let cleanupAt = 0;

  api.post('/api/analyze', (req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (!req.is('application/json')) return res.status(415).json({ error: 'format' });
    const now = Date.now();
    if (now >= cleanupAt) {
      for (const [ip, limit] of requests) if (limit.expires <= now) requests.delete(ip);
      cleanupAt = now + 60_000;
    }
    const ip = req.ip || 'unknown';
    let limit = requests.get(ip);
    if (!limit || now >= limit.expires) {
      limit = { count: 0, expires: now + 60_000 };
      requests.set(ip, limit);
    }
    if (++limit.count > 6) {
      res.set('Retry-After', String(Math.ceil((limit.expires - now) / 1000)));
      return res.status(429).json({ error: 'limit' });
    }
    next();
  }, express.json({ limit: '128kb' }), async (req, res) => {
    const { text, tone } = req.body ?? {};
    if (typeof text !== 'string' || !text.trim() || text.length > MAX_TEXT || !tones.includes(tone)) {
      return res.status(400).json({ error: 'input' });
    }
    if (!analyze) return res.status(503).json({ error: 'unconfigured' });
    try {
      const result = await analyze(text.trim());
      if (!isAssessment(result)) return res.status(502).json({ error: 'response' });
      return res.json(buildAnalysis(result, tone));
    } catch (error) {
      const status = (error as { status?: number })?.status;
      return res.status(status === 429 ? 429 : 502).json({ error: 'provider' });
    }
  });
  const handleError: express.ErrorRequestHandler = (error, _req, res, _next) => {
    res.status(error.status === 413 ? 413 : 400).json({ error: 'input' });
  };
  api.use(handleError);
  return api;
}
