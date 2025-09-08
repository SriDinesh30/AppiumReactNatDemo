// ai/client.ts — Ollama-only

const OLLAMA_BASE = process.env.OLLAMA_BASE_URL || 'http://127.0.0.1:11434';
const OLLAMA_MODEL = process.env.OLLAMA_MODEL || 'llama3.1';

type ChatMsg = {role: 'system' | 'user' | 'assistant'; content: string};

/** Pull JSON out of fences/extra text if a model ever misbehaves */
function extractJson(text: string): string {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }

  const first = text.indexOf('{');
  if (first >= 0) {
    const slice = text.slice(first);
    const last = slice.lastIndexOf('}');
    if (last >= 0) {
      return slice.slice(0, last + 1).trim();
    }
  }
  return text.trim();
}

export async function aiChat(messages: ChatMsg[]): Promise<string> {
  // Node 18+ has global fetch; if you run on older Node, upgrade or polyfill.
  if (typeof globalThis.fetch !== 'function') {
    throw new Error(
      'Global fetch not found. Use Node 18+ or add a fetch polyfill.',
    );
  }

  const res = await fetch(`${OLLAMA_BASE}/api/chat`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({
      model: OLLAMA_MODEL,
      messages,
      stream: false,
      format: 'json', // ← force JSON output
      options: {temperature: 0}, // ← deterministic
    }),
  });

  if (!res.ok) {
    const t = await res.text();
    throw new Error(`Ollama error: ${res.status} ${t}`);
  }

  const data = await res.json();
  const content = data?.message?.content ?? '';
  return extractJson(content);
}
