import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GOOGLE_MODELS } from './src/types/debate.ts';
import {
  executeDebateStep,
  verifyClaimOnDemand,
  type StepExecutionRequest,
} from './server/debateEngine.ts';
import { generateSpeechWav } from './server/ttsService.ts';
import type { SpeakerRole } from './src/types/debate.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, hasApiKey: Boolean(process.env.GEMINI_API_KEY) });
  });

  app.get('/api/models', (_req, res) => {
    res.json({ models: GOOGLE_MODELS });
  });

  app.post('/api/debate/step', async (req, res) => {
    try {
      const body = req.body as StepExecutionRequest;
      if (!body?.config?.motion || !body?.step?.kind) {
        res.status(400).json({ error: 'Nieprawidłowe żądanie kroku debaty.' });
        return;
      }
      const result = await executeDebateStep(body);
      res.json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Nieoczekiwany błąd serwera.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/debate/verify-claim', async (req, res) => {
    try {
      const { claim, motion, speakerId, speakerName, side, model, debateLanguage, speechEntryId } = req.body ?? {};
      if (!claim || typeof claim !== 'string' || claim.trim().length < 5) {
        res.status(400).json({ error: 'Podaj konkretne twierdzenie do weryfikacji (min. 5 znaków).' });
        return;
      }
      const result = await verifyClaimOnDemand({
        claim: claim.trim(),
        motion: String(motion ?? ''),
        speakerId: String(speakerId ?? 'prop_1'),
        speakerName: String(speakerName ?? 'Mówca'),
        side: side === 'opposition' ? 'opposition' : 'proposition',
        model: typeof model === 'string' && model ? model : 'gemini-4-hydrogen',
        debateLanguage: typeof debateLanguage === 'string' ? debateLanguage : 'Polski',
        speechEntryId: typeof speechEntryId === 'string' ? speechEntryId : undefined,
      });
      res.json({ factCheck: result });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Błąd weryfikacji twierdzenia.';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/tts', async (req, res) => {
    try {
      const { text, speakerId, role, language } = req.body ?? {};
      if (!text || typeof text !== 'string' || text.trim().length < 2) {
        res.status(400).json({ error: 'Brak tekstu do syntezy mowy.' });
        return;
      }
      const validRoles: SpeakerRole[] = ['chair', 'secretary', 'proposition', 'opposition', 'judge'];
      const safeRole: SpeakerRole = validRoles.includes(role) ? role : 'proposition';

      const { wav, voiceName, model } = await generateSpeechWav({
        text: text.trim().slice(0, 9000),
        speakerId: typeof speakerId === 'string' ? speakerId : safeRole,
        role: safeRole,
        language: typeof language === 'string' && language.trim() ? language.trim() : 'Polski',
      });

      res.setHeader('Content-Type', 'audio/wav');
      res.setHeader('X-TTS-Voice', voiceName);
      res.setHeader('X-TTS-Model', model);
      res.send(wav);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Nie udało się wygenerować nagrania audio.';
      res.status(500).json({ error: message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distDir = path.resolve(__dirname, 'dist');

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: false,
      },
      appType: 'spa',
    });

    // Vite 8 injects /@vite/client even when hmr/ws are disabled; serve a clean
    // WebSocket-free shim that preserves CSS injection and module hot context APIs.
    app.get('/@vite/client', (_req, res) => {
      res.type('application/javascript').send(`
const sheetsMap = new Map();
export function updateStyle(id, content) {
  let style = sheetsMap.get(id);
  if (!style) {
    style = document.createElement('style');
    style.setAttribute('type', 'text/css');
    style.setAttribute('data-vite-dev-id', id);
    style.textContent = content;
    document.head.appendChild(style);
    sheetsMap.set(id, style);
  } else if (style.textContent !== content) {
    style.textContent = content;
  }
}
export function removeStyle(id) {
  const style = sheetsMap.get(id);
  if (style) {
    document.head.removeChild(style);
    sheetsMap.delete(id);
  }
}
export function createHotContext() {
  return {
    data: {},
    accept() {},
    acceptExports() {},
    dispose() {},
    prune() {},
    decline() {},
    invalidate() {},
    on() {},
    off() {},
    send() {},
  };
}
export function injectQuery(url, queryToInject) {
  if (url[0] !== '.' && url[0] !== '/') return url;
  const pathname = url.replace(/[?#].*$/, '');
  const { search, hash } = new URL(url, 'http://vite.dev');
  return pathname + '?' + queryToInject + (search ? '&' + search.slice(1) : '') + (hash || '');
}
export class ErrorOverlay extends HTMLElement {}
`);
    });

    app.use(vite.middlewares);
  } else if (fs.existsSync(distDir)) {
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`Debata Oksfordzka server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
