import { Router, Request, Response } from 'express';
import { getTicketById, searchSimilarTickets } from '../db/postgres';
import { getEmbedding } from '../lib/embeddings';

export const contextRouter = Router();

interface ContextQuery {
  ticketId?: string;
  title?: string;
}

/**
 * GET /context?ticketId=17507506&title=Internet+Issue
 *
 * Returns the matching ticket record (if found) plus similar past tickets.
 * The extension calls this on page load to pre-warm the context.
 */
contextRouter.get('/', async (req: Request, res: Response) => {
  const { ticketId, title } = req.query as ContextQuery;

  if (!ticketId && !title) {
    res.status(400).json({ error: 'ticketId or title is required' });
    return;
  }

  try {
    // Try exact lookup first
    const exact = ticketId ? await getTicketById(ticketId) : null;

    // Similarity search using the title
    const searchText = title ?? exact?.title ?? '';
    let similarTickets: Awaited<ReturnType<typeof searchSimilarTickets>> = [];

    if (searchText) {
      const embedding = await getEmbedding(searchText).catch(() => null);
      similarTickets = await searchSimilarTickets(searchText, embedding, 5);
    }

    res.json({ exact, similarTickets });
  } catch (err) {
    console.error('[context] Error:', err);
    res.status(500).json({ error: 'Failed to fetch ticket context' });
  }
});
