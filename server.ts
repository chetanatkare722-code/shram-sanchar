import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, Type } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const MODEL_NAME = 'gemini-4-hydrogen';

// Server-side Gemini client using the official @google/genai SDK
function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '6mb' }));

  // Health check endpoint
  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, service: 'shram-sanchar' });
  });

  /**
   * Parse voice/text travel check-in using Gemini.
   * Extracts: currentPlace, destinationPlace, workType, and a simple confirmation sentence.
   */
  app.post('/api/checkin/parse', async (req, res) => {
    try {
      const { text, languageName } = req.body as {
        text?: string;
        languageName?: string;
      };

      if (!text || typeof text !== 'string' || !text.trim()) {
        res.status(400).json({ error: 'Please speak or type your travel update first.' });
        return;
      }

      const ai = getGeminiClient();
      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: `Worker message (${languageName || 'Simple English'}): "${text.trim()}"`,
        config: {
          systemInstruction:
            'You help Indian migrant workers fill a simple travel check-in form. ' +
            'Understand Hindi, Hinglish, English, Bengali, Marathi, Telugu, Tamil, Gujarati, Kannada, Malayalam, Odia, Punjabi, and Assamese. ' +
            'Extract: currentPlace (where they are starting from, or empty string if unknown), ' +
            'destinationPlace (where they are going, or empty string if unknown), ' +
            'workType (choose one simple word/phrase: Construction, Factory, Farming, Household, Transport, Brick Kiln, Shop/Hotel, or Other), ' +
            'and summary (one short, warm sentence in very simple words confirming the trip). ' +
            'NEVER ask for or output Aadhaar, caste, or religion.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              currentPlace: { type: Type.STRING },
              destinationPlace: { type: Type.STRING },
              workType: { type: Type.STRING },
              summary: { type: Type.STRING },
            },
            required: ['currentPlace', 'destinationPlace', 'workType', 'summary'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);
      res.json({
        currentPlace: parsed.currentPlace || '',
        destinationPlace: parsed.destinationPlace || '',
        workType: parsed.workType || 'Other',
        summary: parsed.summary || 'Your travel update is ready to save.',
      });
    } catch (error: unknown) {
      console.error('Check-in parse error:', error);
      const message =
        error instanceof Error ? error.message : 'Could not read the message right now.';
      res.status(500).json({ error: message });
    }
  });

  /**
   * Triage a worker complaint using Gemini (supports optional photo attachment).
   * Sets priority: Critical | High | Normal, category, reason, and simple nextStep.
   */
  app.post('/api/complaint/triage', async (req, res) => {
    try {
      const { text, languageName, photoBase64, photoMimeType } = req.body as {
        text?: string;
        languageName?: string;
        photoBase64?: string;
        photoMimeType?: string;
      };

      if ((!text || !text.trim()) && !photoBase64) {
        res.status(400).json({ error: 'Please speak, type, or attach a photo for your complaint.' });
        return;
      }

      const ai = getGeminiClient();
      const parts: Array<
        | { text: string }
        | { inlineData: { mimeType: string; data: string } }
      > = [];

      if (photoBase64 && photoMimeType) {
        // Strip data URL prefix if present
        const cleanBase64 = photoBase64.includes(',')
          ? photoBase64.split(',')[1]
          : photoBase64;
        parts.push({
          inlineData: {
            mimeType: photoMimeType,
            data: cleanBase64,
          },
        });
      }

      parts.push({
        text: `Worker complaint (${languageName || 'Simple English'}): "${(text || 'Photo attached without text').trim()}"`,
      });

      const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents: { parts },
        config: {
          systemInstruction:
            'You triage complaints from migrant workers in India using very simple language. ' +
            'Understand Hindi, Hinglish, English, and all major Indian languages. ' +
            'Classify priority strictly as "Critical", "High", or "Normal": ' +
            '- "Critical": life danger, accident, serious injury, bleeding, fire, physical violence, trapped/locked inside, severe illness, or child in danger. ' +
            '- "High": unpaid wages for many days, forced work, contractor took ID, no food/water/shelter, dangerous workplace or broken scaffolding, sudden eviction. ' +
            '- "Normal": minor wage delay, small housing repair, general question, or routine request. ' +
            'Provide a short category (2-3 simple words), a short reason (1 simple sentence), and nextStep (1 short simple action; if Critical, say "Call 112 now for emergency help."). ' +
            'NEVER ask for or mention Aadhaar, caste, or religion.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              priority: { type: Type.STRING },
              category: { type: Type.STRING },
              reason: { type: Type.STRING },
              nextStep: { type: Type.STRING },
            },
            required: ['priority', 'category', 'reason', 'nextStep'],
          },
        },
      });

      const raw = (response.text ?? '{}').trim();
      const parsed = JSON.parse(raw);

      const normalizedPriority =
        parsed.priority === 'Critical' || parsed.priority === 'High'
          ? parsed.priority
          : 'Normal';

      res.json({
        priority: normalizedPriority,
        category: parsed.category || 'Worker Complaint',
        reason: parsed.reason || 'We have noted your complaint.',
        nextStep:
          normalizedPriority === 'Critical'
            ? 'Call 112 now for emergency help.'
            : parsed.nextStep || 'Keep your ticket number safe.',
      });
    } catch (error: unknown) {
      console.error('Complaint triage error:', error);
      const message =
        error instanceof Error ? error.message : 'Could not analyze complaint right now.';
      res.status(500).json({ error: message });
    }
  });

  /**
   * Sync endpoint used when offline check-ins or complaints come back online.
   */
  app.post('/api/sync', (req, res) => {
    const { checkIns = [], complaints = [] } = req.body as {
      checkIns?: unknown[];
      complaints?: unknown[];
    };
    res.json({
      ok: true,
      syncedCheckIns: Array.isArray(checkIns) ? checkIns.length : 0,
      syncedComplaints: Array.isArray(complaints) ? complaints.length : 0,
      syncedAt: new Date().toISOString(),
    });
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
    console.log(`Shram Sanchar running on http://localhost:${PORT}`);
  });
}

startServer();
