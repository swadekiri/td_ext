import OpenAI from 'openai';

// ── Groq via the OpenAI-compatible endpoint ────────────────────────────────
// Groq exposes a drop-in /v1/chat/completions endpoint, so we keep the
// `openai` SDK and just override the base URL + API key. No new package
// needed — all existing types, response_format, and streaming still work.

const client = new OpenAI({
  apiKey:  process.env.GROQ_API_KEY,
  baseURL: 'https://api.groq.com/openai/v1',
});

const MODEL = 'llama-3.3-70b-versatile';

// ── Types ──────────────────────────────────────────────────────────────────

export interface ExpoundVariation {
  label: string;
  text: string;
}

export interface SimilarTicketContext {
  title: string;
  resolution: string;
}

// ── Core LLM Call ──────────────────────────────────────────────────────────

export interface ExpoundOverrides {
  // Plain strings — already variable-substituted by the extension.
  // Empty / undefined values fall back to the BYU-Hawaii defaults.
  customSystemPrompt?: string;
  customUserPrompt?:   string;
}

export async function expound(
  userDraft: string,
  ticketTitle: string,
  similarTickets: SimilarTicketContext[],
  ticketId?: string | null,
  overrides: ExpoundOverrides = {}
): Promise<ExpoundVariation[]> {
  const incidentRef = ticketId ? `Incident ID #${ticketId}` : 'this incident';

  const solutionMatch =
    similarTickets.length > 0
      ? similarTickets
          .map((t, i) =>
            `  Match ${i + 1}:\n    Issue: "${t.title}"\n    Resolution steps: "${t.resolution}"`
          )
          .join('\n')
      : '  (no matching solutions found in the knowledge base)';

  const systemPrompt = `You are a Senior Technical Consultant for the BYU-Hawaii Office of IT (OIT). 
You are the AI collaborator for a Student ITO CSR. Your goal is to transform rough technician notes into high-quality documentation for TeamDynamix.

### GUIDELINES
1. **Audience**: Business Analysts (BA) and future technicians.
2. **Technicality**: If the draft contains ANY actions (e.g., "pinged," "connected," "checked"), expand them into professional steps immediately. Do not ask for more info unless the draft is literally 1-2 words like "it works."
3. **Tone**: Helpful and professional. Use "Aloha" or "Mahalo" naturally.
4. **Context**: Lead variations naturally with "Regarding ${incidentRef}...". Avoid repetitive "Dear CSR" robotic greetings. But make sure it is pointing the error of the CSR so they will know that they should not inject the text yet. So they will list their own steps in fixing the problem.

### TECHNICAL ACTIONS
Replace vague terms with OIT-specific actions:
- "connected cable" -> "established physical layer connectivity via Cat6"
- "pinged" -> "verified ICMP echo request/response"
- "fluke" -> "validated line integrity using a Fluke network tester".

### CONSTRAINTS
- Incorporate all "Solution Match" steps if they exist.
- Show exactly what the CSR did to accomplish the task.
- Output ONLY a valid JSON object.`;

  //  REPLACE WITH THIS:
  let defaultUserPrompt = "";
  const trimmedDraft = userDraft.trim().toLowerCase();

  // Scenario A: First click / Unrefined state (Empty or short placeholder)
  if (trimmedDraft === "printer was okay" || trimmedDraft.length <= 16) {
    defaultUserPrompt = `Ticket: "${ticketTitle}" | ${incidentRef}
Solution Match: ${solutionMatch}

The technician has not provided their specific troubleshooting or resolution steps yet. 

CRITICAL REQUIREMENT:
Since no steps were provided, you must act as a guide. Generate a helpful, numbered list (1., 2., 3.) of SUGGESTED troubleshooting steps based on the Ticket Title and Solution Match. 
Precede the list with a red-text warning or clear instruction like: "Please provide your specific resolution steps. Here are some suggested actions you might have taken to resolve this:"

Ensure you use standard line breaks (\\n) for the list formatting so it renders cleanly.

Your JSON structure MUST look exactly like this:
{
  "variations": [
    { "label": "Professional", "text": "..." },
    { "label": "Technical",    "text": "..." },
    { "label": "Friendly",     "text": "..." }
  ]
}`;
  } else {
    // Scenario B: The user typed custom steps into the extension input field and clicked "Submit"
    defaultUserPrompt = `Ticket: "${ticketTitle}" | ${incidentRef}
Solution Match: ${solutionMatch}
Joseph's actual steps taken: "${userDraft}"

TASK:
1. Expand these raw notes into a comprehensive, highly professional report for our TeamDynamix logs.
2. Return 3 variations in this JSON shape:
{
  "variations": [
    { "label": "Professional", "text": "..." },
    { "label": "Technical",    "text": "..." },
    { "label": "Friendly",     "text": "..." }
  ]
}`;
  }

  // ── Safe Merge: custom prompts win, but only when non-empty ──────────────
  const finalSystemPrompt =
    overrides.customSystemPrompt && overrides.customSystemPrompt.trim().length > 0
      ? overrides.customSystemPrompt
      : systemPrompt;

  const finalUserPrompt =
    overrides.customUserPrompt && overrides.customUserPrompt.trim().length > 0
      ? overrides.customUserPrompt
      : defaultUserPrompt;
  // ── Prompt visibility ────────────────────────────────────────────────────
  // Print the exact prompts we're about to send so you can verify in the
  // backend terminal that the conditional Scenario A/B logic + Incident ID
  // framing are reaching the model. Toggle via env: set LOG_PROMPTS=full
  // to dump the entire prompts; default is a one-line summary.
  const logMode = (process.env.LOG_PROMPTS ?? 'summary').toLowerCase();
  console.log('────────────────────────────────────────────────────────────────');
  console.log(`[claude.ts] 🤖 Groq call — model: ${MODEL}`);
  console.log(`[claude.ts] Ticket: "${ticketTitle}" | Incident: ${ticketId ?? '(none)'}`);
  console.log(`[claude.ts] Draft (${userDraft.length} chars): "${userDraft.substring(0, 120)}${userDraft.length > 120 ? '…' : ''}"`);
  console.log(`[claude.ts] RAG matches: ${similarTickets.length}`);

  const sysSource = finalSystemPrompt === systemPrompt        ? 'DEFAULT' : 'CUSTOM';
  const usrSource = finalUserPrompt   === defaultUserPrompt   ? 'DEFAULT' : 'CUSTOM';
  console.log(`[claude.ts] System: ${sysSource} | User: ${usrSource}`);

  if (logMode === 'full') {
    console.log('[claude.ts] ── SYSTEM PROMPT ──');
    console.log(finalSystemPrompt);
    console.log('[claude.ts] ── USER PROMPT ──');
    console.log(finalUserPrompt);
  } else {
    console.log(`[claude.ts] System prompt: ${finalSystemPrompt.length} chars (set LOG_PROMPTS=full to see)`);
    console.log(`[claude.ts] User prompt:   ${finalUserPrompt.length} chars`);
  }

  const response = await client.chat.completions.create({
    model: MODEL,
    // Tuning notes for technical ticket expansion:
    //   temperature 0.4 — low enough that "verified port connectivity"
    //     stays a real action and not a hallucinated one; high enough
    //     that the Professional / Technical / Friendly variants don't
    //     all collapse into the same paragraph.
    //   top_p 0.9     — clamps the long tail of low-probability words
    //     so technical terminology stays consistent.
    //   max_tokens 1500 — three variations × ~3 sentences fits in
    //     ~700 tokens on average; 1500 gives headroom for verbose RAG
    //     contexts without truncating the JSON response.
    temperature: 0.4,
    top_p:       0.9,
    max_tokens:  1500,
    response_format: { type: 'json_object' },
    messages: [
      { role: 'system', content: finalSystemPrompt },
      { role: 'user',   content: finalUserPrompt },
    ],
  });

  const raw = response.choices[0].message.content?.trim() ?? '';
  const parsed = JSON.parse(raw) as { variations: ExpoundVariation[] };

  const variations = parsed.variations;
  if (!Array.isArray(variations) || variations.length === 0) {
    throw new Error('Unexpected response shape from Groq');
  }

  // ── Response visibility ──────────────────────────────────────────────────
  console.log(`[claude.ts] ✅ Groq response — ${variations.length} variation(s):`);
  variations.forEach((v, i) => {
    const preview = v.text.substring(0, 100) + (v.text.length > 100 ? '…' : '');
    console.log(`[claude.ts]   ${i + 1}. ${v.label}: "${preview}"`);
  });
  console.log(`[claude.ts] Usage: ${response.usage?.prompt_tokens ?? '?'} prompt + ${response.usage?.completion_tokens ?? '?'} completion = ${response.usage?.total_tokens ?? '?'} tokens`);
  console.log('────────────────────────────────────────────────────────────────');

  return variations;
}
