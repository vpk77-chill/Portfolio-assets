// Portfolio Assets Plugin - UI logic
// Runs in the browser iframe (full DOM + fetch access)

import type { DesignSpec, PluginToUiMessage } from './types';

const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';
const STORAGE_KEY = 'portfolio-assets-api-key';

const SYSTEM_PROMPT = `You are a Figma UI design generator. Given a design request, respond with ONLY a valid JSON object — no markdown, no explanation.

The JSON must follow this exact schema:
{
  "frame": {
    "name": string,
    "width": number,
    "height": number,
    "backgroundColor": { "r": number, "g": number, "b": number },
    "children": Array<Rectangle | Text>
  }
}

Rectangle node:
{
  "type": "RECTANGLE",
  "name": string,
  "x": number,
  "y": number,
  "width": number,
  "height": number,
  "fill": { "r": number, "g": number, "b": number },
  "cornerRadius": number,   // optional
  "opacity": number         // optional, 0–1
}

Text node:
{
  "type": "TEXT",
  "name": string,
  "x": number,
  "y": number,
  "width": number,
  "characters": string,
  "fontSize": number,
  "fontStyle": "Regular" | "Medium" | "SemiBold" | "Bold",
  "color": { "r": number, "g": number, "b": number }
}

Rules:
- All color values are floats between 0 and 1 (NOT 0–255).
- Default to a mobile frame: 375 × 812 px.
- Use clean, modern design with good spacing and hierarchy.
- Respond with ONLY the JSON object — no markdown fences, no extra text.`;

// ── DOM refs ──────────────────────────────────────────────────────────────────
const apiKeyInput   = document.getElementById('api-key')    as HTMLInputElement;
const promptInput   = document.getElementById('prompt')     as HTMLTextAreaElement;
const generateBtn   = document.getElementById('generate-btn') as HTMLButtonElement;
const cancelBtn     = document.getElementById('cancel-btn') as HTMLButtonElement;
const statusEl      = document.getElementById('status')     as HTMLElement;
const toggleKeyBtn  = document.getElementById('toggle-key') as HTMLButtonElement;

// ── Init ──────────────────────────────────────────────────────────────────────
const savedKey = localStorage.getItem(STORAGE_KEY) ?? '';
if (savedKey) apiKeyInput.value = savedKey;

toggleKeyBtn.addEventListener('click', () => {
  apiKeyInput.type = apiKeyInput.type === 'password' ? 'text' : 'password';
  toggleKeyBtn.textContent = apiKeyInput.type === 'password' ? 'Show' : 'Hide';
});

cancelBtn.addEventListener('click', () => {
  parent.postMessage({ pluginMessage: { type: 'cancel' } }, '*');
});

generateBtn.addEventListener('click', handleGenerate);

// ── Handle generate ───────────────────────────────────────────────────────────
async function handleGenerate() {
  const apiKey = apiKeyInput.value.trim();
  const prompt = promptInput.value.trim();

  if (!apiKey) return setStatus('error', 'Please enter your Anthropic API key.');
  if (!prompt) return setStatus('error', 'Please describe the design you want to generate.');

  localStorage.setItem(STORAGE_KEY, apiKey);

  setLoading(true);
  setStatus('info', 'Asking Claude to generate your design...');

  try {
    const spec = await callClaudeAPI(apiKey, prompt);
    setStatus('info', 'Rendering design on canvas...');
    parent.postMessage({ pluginMessage: { type: 'render-design', spec } }, '*');
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    setStatus('error', `Error: ${message}`);
    setLoading(false);
  }
}

// ── Claude API call ───────────────────────────────────────────────────────────
async function callClaudeAPI(apiKey: string, prompt: string): Promise<DesignSpec> {
  const response = await fetch(CLAUDE_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 4096,
      system: SYSTEM_PROMPT,
      messages: [{ role: 'user', content: prompt }],
    }),
  });

  if (!response.ok) {
    const errBody = await response.json().catch(() => ({}));
    const msg = (errBody as { error?: { message?: string } }).error?.message
      ?? `HTTP ${response.status}`;
    throw new Error(msg);
  }

  const data = await response.json() as { content: Array<{ text: string }> };
  const raw = data.content[0]?.text ?? '';

  // Strip any accidental markdown fences
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  let spec: DesignSpec;
  try {
    spec = JSON.parse(cleaned);
  } catch {
    throw new Error('Claude returned invalid JSON. Try rephrasing your prompt.');
  }

  validateSpec(spec);
  return spec;
}

function validateSpec(spec: unknown): asserts spec is DesignSpec {
  const s = spec as DesignSpec;
  if (!s?.frame?.children || typeof s.frame.width !== 'number') {
    throw new Error('Unexpected response shape from Claude. Try again.');
  }
}

// ── Messages from plugin code ─────────────────────────────────────────────────
window.onmessage = (event: MessageEvent) => {
  const msg = event.data?.pluginMessage as PluginToUiMessage | undefined;
  if (!msg) return;

  if (msg.type === 'render-complete') {
    setStatus('success', `Done! Frame "${msg.frameName}" added to canvas.`);
    setLoading(false);
  }
  if (msg.type === 'render-error') {
    setStatus('error', `Render error: ${msg.message}`);
    setLoading(false);
  }
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function setLoading(on: boolean) {
  generateBtn.disabled = on;
  generateBtn.textContent = on ? 'Generating…' : 'Generate Design';
}

function setStatus(kind: 'info' | 'success' | 'error', text: string) {
  statusEl.textContent = text;
  statusEl.className = `status status--${kind}`;
}
