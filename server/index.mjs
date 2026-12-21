import http from 'node:http';
import { getHealthStatus, handleNoxChatRequest } from './noxProvider.mjs';

const PORT = Number(process.env.PORT || 8787);

// Simple per-IP rate limiter (30 requests per minute)
const rateMap = new Map();
function isRateLimited(ip) {
  const now = Date.now();
  const windowMs = 60_000;
  const entry = rateMap.get(ip) || { count: 0, resetAt: now + windowMs };
  if (now > entry.resetAt) {
    entry.count = 0;
    entry.resetAt = now + windowMs;
  }
  entry.count += 1;
  rateMap.set(ip, entry);
  return entry.count > 30;
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store',
    'X-Content-Type-Options': 'nosniff',
  });
  res.end(JSON.stringify(data));
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (req.method === 'GET' && url.pathname === '/api/nox-health') {
    return sendJson(res, 200, getHealthStatus());
  }

  if (req.method === 'POST' && url.pathname === '/api/nox-chat') {
    const ip = req.socket?.remoteAddress || 'unknown';
    if (isRateLimited(ip)) {
      return sendJson(res, 429, {
        error: 'RATE_LIMITED',
        message: 'Too many requests. Please wait a minute and try again.',
      });
    }

    let raw = '';
    let size = 0;
    req.on('data', (chunk) => {
      size += chunk.length;
      if (size > 256_000) {
        req.destroy();
        return;
      }
      raw += chunk;
    });
    req.on('end', async () => {
      try {
        const body = raw ? JSON.parse(raw) : {};
        const result = await handleNoxChatRequest(body);
        sendJson(res, result.status, result.body);
      } catch {
        sendJson(res, 400, {
          error: 'INVALID_JSON',
          message: 'Request body must be valid JSON.',
        });
      }
    });
    return;
  }

  sendJson(res, 404, { error: 'NOT_FOUND', message: 'Endpoint not found.' });
});

server.listen(PORT, '127.0.0.1', () => {
  const health = getHealthStatus();
  console.log(
    `[NOX AI Server] Listening on http://127.0.0.1:${PORT} (configured=${health.configured}, model=${health.model})`
  );
});
