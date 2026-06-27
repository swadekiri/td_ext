import { Pool, QueryResult, QueryResultRow } from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const pool = new Pool({
  host: process.env.DB_HOST || '172.21.32.1',
  port: parseInt(process.env.DB_PORT || '6432'),
  database: process.env.DB_NAME || 'tickets',
  user: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 3_000,
});

pool.on('error', (err) => {
  console.error('[DB] Unexpected pool error:', err.message);
});

// ── Retry helper ───────────────────────────────────────────────────────────
// Retries on transient network/connection errors only. Auth failures
// (28000 / 28P01 — e.g. "no pg_hba.conf entry") are NOT retried because
// they will never succeed without operator intervention.
const TRANSIENT_CODES = new Set([
  'ECONNREFUSED', 'ETIMEDOUT', 'ECONNRESET', 'EAI_AGAIN',
  '57P01', // admin_shutdown
  '57P03', // cannot_connect_now
  '08000', '08001', '08003', '08004', '08006', '08007', // connection exceptions
]);

async function withRetry<T>(
  fn: () => Promise<T>,
  attempts = 3,
  baseDelayMs = 400
): Promise<T> {
  let lastErr: any;
  for (let i = 0; i < attempts; i++) {
    try {
      return await fn();
    } catch (err: any) {
      lastErr = err;
      const code = err?.code ?? '';
      const isTransient = TRANSIENT_CODES.has(code);
      if (!isTransient || i === attempts - 1) throw err;

      const delay = baseDelayMs * Math.pow(2, i); // 400ms, 800ms, 1600ms
      console.warn(
        `[DB] Transient error ${code} — retrying in ${delay}ms ` +
        `(attempt ${i + 1}/${attempts}): ${err.message}`
      );
      await new Promise((r) => setTimeout(r, delay));
    }
  }
  throw lastErr;
}

async function query<T extends QueryResultRow>(
  text: string,
  params: any[]
): Promise<QueryResult<T>> {
  return withRetry(() => pool.query<T>(text, params));
}

// ── Types ──────────────────────────────────────────────────────────────────

export interface SimilarTicket {
  ticket_id: string;
  title: string;
  description: string | null;
  resolution: string;
  category: string | null;
  similarity: number;
}

// ── Queries ────────────────────────────────────────────────────────────────

/**
 * Vector similarity search (requires pgvector + pre-computed embeddings).
 * Falls back to full-text search if no embedding is provided.
 */
export async function searchSimilarTickets(
  queryText: string,
  queryEmbedding: number[] | null,
  limit = 5
): Promise<SimilarTicket[]> {
  if (queryEmbedding && queryEmbedding.length > 0) {
    const vectorLiteral = `[${queryEmbedding.join(',')}]`;
    const result = await query<SimilarTicket>(
      `SELECT
         ticket_id,
         title,
         description,
         resolution,
         category,
         1 - (embedding <=> $1::vector) AS similarity
       FROM tickets
       WHERE resolution IS NOT NULL AND resolution <> ''
       ORDER BY embedding <=> $1::vector
       LIMIT $2`,
      [vectorLiteral, limit]
    );
    return result.rows;
  }

  // Full-text search fallback
  const result = await pool.query<SimilarTicket>(
    `SELECT
       ticket_id,
       title,
       description,
       resolution,
       category,
       ts_rank(
         to_tsvector('english', COALESCE(title,'') || ' ' || COALESCE(description,'')),
         plainto_tsquery('english', $1)
       ) AS similarity
     FROM tickets
     WHERE
       resolution IS NOT NULL AND resolution <> ''
       AND to_tsvector('english', COALESCE(title,'') || ' ' || COALESCE(description,''))
           @@ plainto_tsquery('english', $1)
     ORDER BY similarity DESC
     LIMIT $2`,
    [queryText, limit]
  );
  return result.rows;
}

export async function getTicketById(ticketId: string) {
  const result = await query(
    'SELECT * FROM tickets WHERE ticket_id = $1 LIMIT 1',
    [ticketId]
  );
  return result.rows[0] ?? null;
}

export default pool;
