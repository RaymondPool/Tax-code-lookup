import 'dotenv/config';
import express from 'express';
import Anthropic from '@anthropic-ai/sdk';
import stripeWebhook from './routes/stripeWebhook.js';
import stripeRoutes from './routes/stripe.js';
import firmsRoutes from './routes/firms.js';
import historyRoutes from './routes/history.js';
import { requireAuthOrAnonTrial } from './middleware/anonTrial.js';

const app = express();

// Render sits behind a reverse proxy — needed so req.ip reflects the real
// client IP (X-Forwarded-For) instead of the proxy's, for the anon IP cap.
app.set('trust proxy', 1);

// Manual CORS — handles everything explicitly
app.use((req, res, next) => {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Anon-Id');
  
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  
  next();
});

// Webhook must be mounted with raw body BEFORE express.json()
app.use('/api/stripe/webhook', express.raw({ type: 'application/json' }), stripeWebhook);

app.use(express.json());

app.use('/api/firms', firmsRoutes);
app.use('/api/stripe', stripeRoutes);
app.use('/api/history', historyRoutes);

const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_API_KEY ?? null
});

app.post('/api/lookup', requireAuthOrAnonTrial, async (req, res) => {
  const { query } = req.body;

  try {
    const message = await client.messages.create({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 1024,
      messages: [
        {
          role: 'user',
          content: `You are a tax code expert. Look up and explain this IRC section or tax concept: ${query}`
        }
      ]
    });

    // Safely extract text from the SDK response. The `content` field may be an
    // array of segments or a string depending on model and SDK version.
    let resultText = '';
    if (message && message.content) {
      if (Array.isArray(message.content)) {
        resultText = message.content.map(c => (c && (c.text ?? (typeof c === 'string' ? c : ''))) ).filter(Boolean).join('\n\n');
      } else if (typeof message.content === 'string') {
        resultText = message.content;
      } else {
        resultText = JSON.stringify(message.content);
      }
    } else {
      resultText = JSON.stringify(message ?? {});
    }

    res.json({
      result: resultText,
      ...(req.isAnon ? { trialRemaining: req.trialRemaining } : {}),
    });
  } catch (error) {
    console.error('Anthropic API error:', error);
    res.status(500).json({ error: 'Failed to fetch tax code information', detail: String(error) });
  }
});

app.listen(3001, () => {
  console.log('Server running on port 3001');
});