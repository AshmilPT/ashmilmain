const MODEL = process.env.AI_GATEWAY_MODEL || 'zai/glm-4.7-flash';

function sendJson(res, status, payload) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store, max-age=0');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.end(JSON.stringify(payload));
}

async function readJson(req, maxBytes = 12000) {
  if (req.body && typeof req.body === 'object') return req.body;
  if (typeof req.body === 'string') {
    try { return JSON.parse(req.body); } catch (_) { return null; }
  }
  return new Promise((resolve) => {
    const chunks = [];
    let size = 0;
    let tooLarge = false;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > maxBytes) tooLarge = true;
      else if (!tooLarge) chunks.push(chunk);
    });
    req.on('end', () => {
      if (tooLarge) return resolve(null);
      try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); }
      catch (_) { resolve(null); }
    });
    req.on('error', () => resolve(null));
  });
}

function parseMessages(input) {
  if (!Array.isArray(input) || input.length < 1) return null;
  const messages = input.slice(-8).map((item) => {
    if (!item || !['user', 'assistant'].includes(item.role) || typeof item.content !== 'string') return null;
    const content = item.content.trim();
    if (!content || content.length > 1500) return null;
    return { role: item.role, content };
  });
  if (messages.some((item) => !item)) return null;
  if (messages[messages.length - 1].role !== 'user') return null;
  const total = messages.reduce((sum, item) => sum + item.content.length, 0);
  return total <= 6500 ? messages : null;
}

function rateLimit(req, scope, limit = 8, windowMs = 60000) {
  const headers = req.headers || {};
  const forwarded = headers['x-real-ip'] || headers['x-forwarded-for'] || 'unknown';
  const ip = String(forwarded).split(',')[0].trim().slice(0, 80) || 'unknown';
  const key = scope + ':' + ip;
  const now = Date.now();
  const store = globalThis.__ashmilAiRateLimits || (globalThis.__ashmilAiRateLimits = new Map());
  let item = store.get(key);
  if (!item || now - item.start >= windowMs) item = { start: now, count: 0 };
  item.count += 1;
  store.set(key, item);
  if (store.size > 2500) {
    for (const [storedKey, storedValue] of store) {
      if (now - storedValue.start > windowMs * 2) store.delete(storedKey);
    }
  }
  return item.count <= limit;
}

async function askGateway(req, system, messages, maxTokens = 550) {
  const headers = req.headers || {};
  // Vercel Functions receive their short-lived project OIDC token on this request header.
  const token = headers['x-vercel-oidc-token'] || process.env.VERCEL_OIDC_TOKEN || process.env.AI_GATEWAY_API_KEY;
  if (!token) {
    const error = new Error('AI authentication is not available on this deployment.');
    error.status = 503;
    error.code = 'AI_AUTH_MISSING';
    throw error;
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 18000);
  try {
    const response = await fetch('https://ai-gateway.vercel.sh/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: 'Bearer ' + token,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: MODEL,
        messages: [{ role: 'system', content: system }, ...messages],
        temperature: 0.35,
        max_tokens: maxTokens
      }),
      signal: controller.signal
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      const detail = data && data.error && data.error.message;
      const error = new Error(typeof detail === 'string' ? detail.slice(0, 500) : 'AI Gateway request failed.');
      error.status = response.status;
      error.code = response.status === 402 || response.status === 403
        ? 'AI_GATEWAY_BILLING'
        : (data && data.error && data.error.type) || 'AI_GATEWAY_FAILED';
      throw error;
    }
    const reply = data && data.choices && data.choices[0] && data.choices[0].message && data.choices[0].message.content;
    if (typeof reply !== 'string' || !reply.trim()) {
      const error = new Error('The AI provider returned an empty response.');
      error.status = 502;
      error.code = 'EMPTY_AI_REPLY';
      throw error;
    }
    return { reply: reply.trim(), model: MODEL };
  } catch (error) {
    if (error && error.name === 'AbortError') {
      error.status = 504;
      error.code = 'AI_TIMEOUT';
      error.message = 'The AI request timed out.';
    }
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

function safeStatus(error) {
  const status = Number(error && error.status);
  if (status === 429) return 429;
  if (status === 504) return 504;
  if (status === 402 || status === 403) return 503;
  if (status >= 400 && status < 500) return 503;
  return 502;
}

module.exports = { MODEL, sendJson, readJson, parseMessages, rateLimit, askGateway, safeStatus };
