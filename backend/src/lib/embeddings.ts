/**
 * Embedding provider — auto-selects based on available API keys.
 *
 * Priority:  Voyage AI  →  OpenAI  →  null (falls back to full-text search)
 */

// ── Voyage AI ──────────────────────────────────────────────────────────────

async function getVoyageEmbedding(text: string): Promise<number[]> {
  const model = process.env.VOYAGE_MODEL || 'voyage-2';
  const response = await fetch('https://api.voyageai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.VOYAGE_API_KEY}`,
    },
    body: JSON.stringify({ input: [text], model }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`Voyage API error ${response.status}: ${body}`);
  }

  const data = (await response.json()) as { data: { embedding: number[] }[] };
  return data.data[0].embedding;
}

// ── OpenAI ─────────────────────────────────────────────────────────────────

async function getOpenAIEmbedding(text: string): Promise<number[]> {
  const model = 'text-embedding-3-small';
  const response = await fetch('https://api.openai.com/v1/embeddings', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
    },
    body: JSON.stringify({ input: text, model }),
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`OpenAI API error ${response.status}: ${body}`);
  }

  const data = (await response.json()) as { data: { embedding: number[] }[] };
  return data.data[0].embedding;
}

// ── Public API ─────────────────────────────────────────────────────────────

export async function getEmbedding(text: string): Promise<number[] | null> {
  if (process.env.VOYAGE_API_KEY) {
    return getVoyageEmbedding(text);
  }
  if (process.env.OPENAI_API_KEY) {
    return getOpenAIEmbedding(text);
  }
  // No embedding provider → caller falls back to full-text search
  return null;
}
