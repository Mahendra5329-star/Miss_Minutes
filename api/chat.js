// Vercel serverless function. Keep GEMINI_API_KEY on the server; never put it in app.js.
// Uses the free Gemini tier: tries a Flash model first, then falls back to Flash-Lite.
const DEFAULT_MODELS = ['gemini-3.8-flash', 'gemini-3.5-flash-lite'];

const INSTRUCTIONS =
  'You are Miss Minutes, a friendly, playful, concise clock-themed personal assistant. Do not claim to access devices, timelines, private files, or perform actions you cannot actually perform. Be clear when a task requires the user to tap a control.';

function getModels() {
  const primary = process.env.GEMINI_MODEL;
  const fallback = process.env.GEMINI_FALLBACK_MODEL;
  const list = [primary || DEFAULT_MODELS[0], fallback || DEFAULT_MODELS[1]];
  return [...new Set(list)];
}

async function callGemini(model, apiKey, message) {
  const upstream = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: INSTRUCTIONS }] },
        contents: [{ role: 'user', parts: [{ text: message }] }],
        generationConfig: { maxOutputTokens: 1000 }
      })
    }
  );
  const data = await upstream.json().catch(() => ({}));
  return { upstream, data };
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed. Send a POST request.' });
  }

  let body = req.body;
  if (typeof body === 'string') {
    try { body = JSON.parse(body); }
    catch { return res.status(400).json({ error: 'Request body must be valid JSON.' }); }
  }

  const message = typeof body?.message === 'string' ? body.message.trim() : '';
  if (!message || message.length > 4000) {
    return res.status(400).json({ error: 'Message must contain 1–4000 characters.' });
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.GEMINI_KEY;
  if (!apiKey) {
    console.error('GEMINI_API_KEY is not configured for this deployment.');
    return res.status(503).json({ error: 'AI is not configured. Add GEMINI_API_KEY in the Vercel Production environment variables.' });
  }

  try {
    let lastStatus = 0;
    for (const model of getModels()) {
      const { upstream, data } = await callGemini(model, apiKey, message);

      if (upstream.ok) {
        const parts = data?.candidates?.[0]?.content?.parts ?? [];
        const reply = parts.map((p) => p.text ?? '').join('').trim();
        if (reply) return res.status(200).json({ reply });
        console.error(`Gemini (${model}) returned no text.`);
        lastStatus = 204;
        continue; // try the next model
      }

      lastStatus = upstream.status;
      console.error(`Gemini (${model}) failed:`, upstream.status, data?.error?.status || 'unknown_error');

      // Bad/blocked key: fallback will not help.
      if (upstream.status === 400 || upstream.status === 401 || upstream.status === 403) {
        return res.status(502).json({ error: 'Gemini rejected the API key or request. Check GEMINI_API_KEY in Vercel.' });
      }
      // 404 / 429 / 5xx: try the next model (e.g. Flash-Lite).
    }

    if (lastStatus === 429) {
      return res.status(502).json({ error: 'Gemini free-tier rate limit reached. Wait a minute and try again.' });
    }
    if (lastStatus === 204) {
      return res.status(502).json({ error: 'The AI returned an empty response. Please try again.' });
    }
    return res.status(502).json({ error: `Gemini could not complete the request (provider status ${lastStatus}).` });
  } catch (error) {
    console.error('Miss Minutes API function error:', error?.message || 'unknown error');
    return res.status(500).json({ error: 'Assistant service temporarily unavailable. Please try again.' });
  }
}
