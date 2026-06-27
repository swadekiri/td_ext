import { Router, Request, Response } from 'express';
import { searchSimilarTickets, SimilarTicket } from '../db/postgres';
import { getEmbedding } from '../lib/embeddings';
import { expound } from '../lib/claude';

export const expoundRouter = Router();

interface ExpoundBody {
  userInput: string;
  ticketContext: {
    ticketId?: string;
    title?: string;
  };
  // Optional user-supplied overrides (already variable-substituted in
  // the extension). If absent, claude.ts falls back to BYU-Hawaii
  // defaults. If present, they're sent verbatim to Groq.
  customSystemPrompt?: string;
  customUserPrompt?:   string;
}

// ── Circuit breaker ──────────────────────────────────────────────────────────
// Once the DB fails, skip it for COOLDOWN_MS so we don't add ~3s of retry
// latency to every subsequent request. After the cooldown we try once more.
const COOLDOWN_MS = 60_000;
let dbOfflineUntil = 0;

expoundRouter.post('/', async (req: Request, res: Response) => {
  const {
    userInput,
    ticketContext,
    customSystemPrompt,
    customUserPrompt,
  } = req.body as ExpoundBody;

  if (!userInput || typeof userInput !== 'string' || userInput.trim().length < 3) {
    res.status(400).json({ error: 'userInput must be at least 3 characters' });
    return;
  }

  const title    = ticketContext?.title    ?? 'IT Support Ticket';
  const ticketId = ticketContext?.ticketId ?? null;
  const searchQuery = `${title} ${userInput}`.trim();

  console.log(`📡 Incoming Request for Ticket: ${title}`);

  // ── Step 1: Try RAG only if circuit breaker is closed ──────────────────────
  let similarTickets: SimilarTicket[] = [];

  if (Date.now() >= dbOfflineUntil) {
    try {
      const embedding = await getEmbedding(searchQuery).catch(() => null);
      similarTickets = await searchSimilarTickets(searchQuery, embedding, 5);
      console.log(`[expound] RAG found ${similarTickets.length} similar ticket(s)`);
    } catch (err: any) {
      dbOfflineUntil = Date.now() + COOLDOWN_MS;
      console.log(`[expound] DB offline (${err?.code ?? 'UNKNOWN'}) — skipping RAG for ${COOLDOWN_MS / 1000}s`);
    }
  }

  // ── Step 2: Always run OpenAI, regardless of DB state ──────────────────────
  try {
    const variations = await expound(
      userInput.trim(),
      title,
      similarTickets.map((t) => ({ title: t.title, resolution: t.resolution })),
      ticketId,
      { customSystemPrompt, customUserPrompt }
    );
    res.json({ variations, similarCount: similarTickets.length });
  } catch (err: any) {
    console.error('[expound] OpenAI generation failed:', err.message);
    res.status(502).json({ error: `AI generation failed: ${err.message}` });
  }
});
