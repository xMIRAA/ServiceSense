// Talks to Google Gemini. Docs: https://aistudio.google.com/docs/structured-output
const GEMINI_URL = 'https://generativelanguage.googleapis.com/v1beta/interactions';
const DEFAULT_MODEL = 'gemini-3.5-flash-lite';
const TIMEOUT_MS = 15000;
const RETRY_WAIT_MS = 1500;

async function askGemini({ system, input, schema }, { fetchFn = fetch, retryWaitMs = RETRY_WAIT_MS } = {}) {
  const key = process.env.GEMINI_API_KEY;
  if (!key) throw new Error('GEMINI_API_KEY is not set in ai-service/.env');

  const send = () => fetchFn(GEMINI_URL, {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-goog-api-key': key },
    body: JSON.stringify({
      model: process.env.GEMINI_MODEL || DEFAULT_MODEL,
      system_instruction: system,
      input,
      response_format: { type: 'text', mime_type: 'application/json', schema },
      store: false,
    }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });

  let response = await send();
  if (response.status === 503) {
    // 503 means Gemini is busy, which usually passes quickly. Try once more.
    await new Promise((resolve) => setTimeout(resolve, retryWaitMs));
    response = await send();
  }

  const body = await response.json().catch(() => null);
  if (!response.ok) {
    const error = (Array.isArray(body) ? body[0] : body)?.error; // Google sometimes wraps the error in a list
    throw new Error(`Gemini error ${response.status}: ${error?.message ?? 'no details'}`);
  }
  if (body?.status !== 'completed') throw new Error(`Gemini did not finish (status: ${body?.status})`);

  const text = (body.steps ?? [])
    .filter((step) => step.type === 'model_output')
    .flatMap((step) => step.content ?? [])
    .filter((part) => part.type === 'text')
    .map((part) => part.text)
    .join('');
  return JSON.parse(text);
}

module.exports = { askGemini, DEFAULT_MODEL };
