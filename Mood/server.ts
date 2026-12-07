import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import { initiateMpesaStkPush, isMpesaConfigured, normalizeKenyanPhone } from './src/server/mpesa.ts';

async function main() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'mood-boutique',
      supabaseConfigured: Boolean(
        process.env.VITE_SUPABASE_URL && process.env.VITE_SUPABASE_ANON_KEY
      ),
      mpesaConfigured: isMpesaConfigured(),
    });
  });

  app.post('/api/payments/mpesa/stk-push', async (req, res) => {
    const body = req.body as {
      orderNumber?: string;
      phoneNumber?: string;
      amountKes?: number;
    };
    const phoneNumber = (body.phoneNumber || '').trim();
    const orderNumber = (body.orderNumber || '').trim();
    const amountKes = Number(body.amountKes || 0);

    if (!orderNumber || !phoneNumber || !Number.isFinite(amountKes) || amountKes <= 0) {
      return res.status(400).json({ error: 'orderNumber, phoneNumber, and positive amountKes are required.' });
    }

    const normalized = normalizeKenyanPhone(phoneNumber);
    if (!normalized) {
      return res.status(400).json({
        error: 'Enter a valid Safaricom phone number (e.g., 0712345678 or 254712345678).',
      });
    }

    const result = await initiateMpesaStkPush({
      phoneNumber: normalized,
      amountKes,
      accountReference: orderNumber,
      transactionDesc: 'MOOD BOUTIQUE',
    });

    if (!result.ok) {
      return res.status(result.configured ? 400 : 501).json({
        configured: result.configured,
        error: result.error,
      });
    }

    return res.json({
      configured: true,
      checkoutRequestId: result.checkoutRequestId,
      customerMessage: result.customerMessage,
    });
  });

  app.get('/robots.txt', (req, res) => {
    const origin =
      process.env.APP_URL?.replace(/\/$/, '') ||
      `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    res
      .type('text/plain')
      .send(`User-agent: *\nAllow: /\nDisallow: /admin\nSitemap: ${origin}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const origin =
      process.env.APP_URL?.replace(/\/$/, '') ||
      `${req.protocol}://${req.get('host') || 'localhost:3000'}`;
    const paths = ['/', '/shop', '/new-arrivals', '/collections', '/about', '/contact'];
    const urls = paths
      .map(
        (p) =>
          `<url><loc>${origin}${p}</loc><changefreq>daily</changefreq><priority>${
            p === '/' ? '1.0' : '0.8'
          }</priority></url>`
      )
      .join('\n');

    res
      .type('application/xml')
      .send(
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`
      );
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (isProd) {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const idx = path.join(distDir, 'index.html');
      if (fs.existsSync(idx)) return res.sendFile(idx);
      return res.status(404).send('Build output not found.');
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`MOOD BOUTIQUE server listening on http://0.0.0.0:${port}`);
  });
}

void main();
