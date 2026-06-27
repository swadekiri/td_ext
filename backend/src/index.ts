import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { expoundRouter } from './routes/expound';
import { contextRouter } from './routes/context';

dotenv.config();

const app = express();
const PORT = parseInt(process.env.PORT || '3000');

// ── CORS ───────────────────────────────────────────────────────────────────
// Three trust tiers, evaluated in order:
//
//   Tier 1 — TRUSTED DOMAINS  (production endpoint + the TDX portal):
//             • https://byuh-ai.triplejitservices.online (our backend tunnel)
//             • https://byuh.teamdynamix.com             (BYUH TDX portal)
//             • https://*.teamdynamix.com                (sandbox/dev TDX)
//             • localhost on any port                    (local dev)
//
//   Tier 2 — EXTENSION PROTOCOLS  (any installed browser extension):
//             • chrome-extension://    (Chrome / Edge / Brave / etc.)
//             • moz-extension://       (Firefox)
//             • safari-web-extension:// (Safari MV3)
//          Optionally restricted to specific IDs via ALLOWED_EXTENSION_IDS.
//
//   Tier 3 — ENV-CONFIGURED ORIGINS  (operator additions via ALLOWED_ORIGINS):
//             Exact full-origin strings, comma-separated.
//
// Rejections return cb(null, false) so the preflight responds 204 with no
// CORS headers — the browser blocks with "Missing Allow Origin", but the
// server NEVER 500s on OPTIONS.

const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS ?? '')
  .split(',').map((s) => s.trim()).filter(Boolean);

const ALLOWED_EXTENSION_IDS = (process.env.ALLOWED_EXTENSION_IDS ?? '')
  .split(',').map((s) => s.trim()).filter(Boolean);

const TRUSTED_EXACT_ORIGINS = [
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'https://byuh-ai.triplejitservices.online', // production backend tunnel
  'https://byuh.teamdynamix.com',              // BYUH TeamDynamix portal
];

// Regex predicates for "domain families" we trust (e.g. any TDX subdomain).
const TRUSTED_DOMAIN_PATTERNS: RegExp[] = [
  /^https:\/\/[a-z0-9-]+\.teamdynamix\.com$/i, // *.teamdynamix.com (sandbox/dev)
  /^https?:\/\/localhost(:\d+)?$/i,             // localhost any port
  /^https?:\/\/127\.0\.0\.1(:\d+)?$/i,          // 127.0.0.1 any port
];

const EXTENSION_PROTOCOL_RE = /^(?:chrome|moz|safari-web)-extension:\/\/(.+)$/;

function isOriginAllowed(origin: string | undefined): boolean {
  // No Origin header → server-to-server / curl / health probe. Allow.
  if (!origin) return true;

  // ── Tier 1: trusted exact origins + domain-family patterns ──
  if (TRUSTED_EXACT_ORIGINS.includes(origin)) return true;
  if (TRUSTED_DOMAIN_PATTERNS.some((re) => re.test(origin))) return true;

  // ── Tier 2: any installed browser extension ──
  // Optionally locked down via ALLOWED_EXTENSION_IDS (if set, IDs must match;
  // if empty, every extension is allowed — useful while testing).
  const extMatch = origin.match(EXTENSION_PROTOCOL_RE);
  if (extMatch) {
    const id = extMatch[1];
    if (ALLOWED_EXTENSION_IDS.length === 0) {
      console.log(`[TDX AI] CORS open-mode: allowing extension ${id}`);
      return true;
    }
    return ALLOWED_EXTENSION_IDS.includes(id);
  }

  // ── Tier 3: operator-added exact origins via env ──
  if (ALLOWED_ORIGINS.includes(origin)) return true;

  return false;
}

const corsOptions: cors.CorsOptions = {
  origin(origin, cb) {
    if (isOriginAllowed(origin)) {
      cb(null, true);
    } else {
      // ⚠ DO NOT throw / pass an Error — that 500s the preflight.
      // Just return false: cors omits the CORS headers, the response
      // stays 204, and the browser blocks the request with a clean
      // "Missing Allow Origin" message instead of a 500.
      console.warn(`[TDX AI] ⛔ CORS rejected origin: ${origin}`);
      cb(null, false);
    }
  },
  methods:              ['GET', 'POST', 'OPTIONS'],
  allowedHeaders:       [
    'Content-Type',
    'Authorization',
    'X-Requested-With',
    'ngrok-skip-browser-warning',
  ],
  exposedHeaders:       ['Content-Type'],
  credentials:          false,
  optionsSuccessStatus: 204,   // ✓ preflight always 204, never 500
  maxAge:               86400, // cache preflight 24h, fewer round-trips
};

// Mount BEFORE express.json so OPTIONS doesn't try to parse a body.
app.use(cors(corsOptions));
app.options('*', cors(corsOptions));

app.use(express.json({ limit: '64kb' }));

app.use((req, _res, next) => {
  console.log(`[TDX AI] ${req.method} ${req.url} (origin: ${req.headers.origin ?? 'none'})`);
  next();
});

// ── Routes ─────────────────────────────────────────────────────────────────
app.use('/expound', expoundRouter);
app.use('/context', contextRouter);

app.get('/health', (_req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use((req, res) => {
  res.status(404).json({ error: `No route for ${req.method} ${req.url}` });
});

// ── Start ──────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`[TDX AI] Backend running on http://localhost:${PORT}`);
  console.log(`[TDX AI] DB  → ${process.env.DB_HOST}:${process.env.DB_PORT}/${process.env.DB_NAME}`);
  if (!process.env.GROQ_API_KEY) {
    console.warn('[TDX AI] WARNING: GROQ_API_KEY is not set — /expound will fail');
  }
  if (!process.env.OPENAI_API_KEY && !process.env.VOYAGE_API_KEY) {
    console.warn('[TDX AI] NOTE: No embeddings key (OPENAI_API_KEY or VOYAGE_API_KEY) — RAG falls back to full-text search');
  }
});
