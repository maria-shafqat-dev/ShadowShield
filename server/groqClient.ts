import dotenv from 'dotenv';
dotenv.config();

export class MissingGroqKeyError extends Error {
  status = 503;

  constructor() {
    super('The GROQ_API_KEY is not configured on the server. Please add your Groq API key in Settings > Secrets.');
    this.name = 'MissingGroqKeyError';
  }
}

export function getGroqApiKey(): string {
  const apiKey = process.env.GROQ_API_KEY || process.env.API_KEY;
  if (!apiKey) {
    throw new MissingGroqKeyError();
  }
  return apiKey;
}

let cachedModels: string[] | null = null;
let modelsCacheExpiresAt = 0;

async function fetchAvailableGroqModels(apiKey: string): Promise<string[]> {
  const now = Date.now();
  if (cachedModels && now < modelsCacheExpiresAt) {
    return cachedModels;
  }

  try {
    const res = await fetch('https://api.groq.com/openai/v1/models', {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
      },
    });
    if (res.ok) {
      const data = (await res.json().catch(() => ({}))) as {
        data?: Array<{ id?: string }>;
      };
      if (Array.isArray(data.data)) {
        const ids = data.data
          .map((m) => m?.id)
          .filter((id): id is string => typeof id === 'string' && id.length > 0);
        if (ids.length > 0) {
          cachedModels = ids;
          modelsCacheExpiresAt = now + 10 * 60 * 1000;
          return ids;
        }
      }
    }
  } catch {
    // ignore fetch error
  }

  return [
    'meta-llama/llama-4-scout-17b-16e-instruct',
    'meta-llama/llama-4-maverick-17b-128e-instruct',
    'openai/gpt-oss-120b',
    'llama-3.1-8b-instant',
    'llama-3.3-70b-versatile',
    'deepseek-r1-distill-llama-70b',
    'gemma2-9b-it',
  ];
}

export async function callGroqChat(params: {
  systemInstruction?: string;
  prompt: string;
  jsonMode?: boolean;
  vision?: { imageBase64: string; mimeType: string };
  model?: string;
  timeoutMs?: number;
}): Promise<string> {
  const apiKey = getGroqApiKey();
  const timeoutMs = params.timeoutMs ?? 30000;

  const availableModels = await fetchAvailableGroqModels(apiKey);
  
  const candidateModels: string[] = [];
  if (params.model) {
    candidateModels.push(params.model);
  }
  if (params.vision) {
    candidateModels.push(
      'meta-llama/llama-4-scout-17b-16e-instruct',
      'meta-llama/llama-4-maverick-17b-128e-instruct',
      'llama-3.2-90b-vision-preview'
    );
  } else {
    candidateModels.push(
      'openai/gpt-oss-120b',
      'llama-3.1-8b-instant',
      'llama-3.3-70b-versatile',
      'deepseek-r1-distill-llama-70b',
      'gemma2-9b-it'
    );
  }

  for (const m of availableModels) {
    if (!candidateModels.includes(m)) {
      if (params.vision) {
        if (m.includes('vision') || m.includes('scout') || m.includes('maverick') || m.includes('llama-4')) {
          candidateModels.push(m);
        }
      } else {
        if (!m.includes('audio') && !m.includes('embed') && !m.includes('whisper') && !m.includes('guard')) {
          candidateModels.push(m);
        }
      }
    }
  }

  const messages: Array<{ role: string; content: string | Array<Record<string, unknown>> }> = [];
  if (params.systemInstruction) {
    messages.push({ role: 'system', content: params.systemInstruction });
  }

  if (params.vision) {
    let base64Data = params.vision.imageBase64;
    if (base64Data.startsWith('data:')) {
      const commaIdx = base64Data.indexOf(',');
      if (commaIdx !== -1) {
        base64Data = base64Data.slice(commaIdx + 1);
      }
    }
    messages.push({
      role: 'user',
      content: [
        { type: 'text', text: params.prompt },
        {
          type: 'image_url',
          image_url: {
            url: `data:${params.vision.mimeType};base64,${base64Data}`,
          },
        },
      ],
    });
  } else {
    messages.push({ role: 'user', content: params.prompt });
  }

  let lastError: unknown;

  for (const model of candidateModels) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);

    try {
      const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model,
          messages,
          ...(params.jsonMode ? { response_format: { type: 'json_object' } } : {}),
        }),
        signal: controller.signal,
      });

      clearTimeout(timer);

      const data = (await response.json().catch(() => ({}))) as {
        choices?: Array<{ message?: { content?: string } }>;
        error?: { message?: string; code?: number | string };
      };

      if (!response.ok || data.error) {
        const errMsg = data.error?.message || `Groq API error (status ${response.status})`;
        lastError = new Error(errMsg);
        if (response.status === 400 || response.status === 404 || errMsg.toLowerCase().includes('model')) {
          continue;
        }
        throw lastError;
      }

      const content = data.choices?.[0]?.message?.content;
      if (typeof content !== 'string') {
        lastError = new Error('Groq API returned empty response.');
        continue;
      }

      return content;
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if ((err as Error).name === 'AbortError') {
        throw new Error('Groq API request timed out.');
      }
    }
  }

  throw lastError || new Error('All available Groq models failed to generate a response.');
}

export async function callGroqJson<T>(params: {
  systemInstruction?: string;
  prompt: string;
  vision?: { imageBase64: string; mimeType: string };
  model?: string;
  timeoutMs?: number;
}): Promise<T> {
  const text = await callGroqChat({
    ...params,
    jsonMode: true,
  });

  let cleanText = text.trim();
  if (cleanText.startsWith('```json')) {
    cleanText = cleanText.slice(7);
  } else if (cleanText.startsWith('```')) {
    cleanText = cleanText.slice(3);
  }
  if (cleanText.endsWith('```')) {
    cleanText = cleanText.slice(0, -3);
  }
  cleanText = cleanText.trim();

  try {
    return JSON.parse(cleanText) as T;
  } catch (err) {
    throw new Error(`Failed to parse Groq JSON response: ${(err as Error).message}\nRaw text: ${text.slice(0, 300)}`);
  }
}

export function formatGroqErrorMessage(error: unknown): { status: number; message: string } {
  if (error instanceof MissingGroqKeyError) {
    return { status: 503, message: error.message };
  }
  if (!(error instanceof Error)) {
    return { status: 500, message: 'An unexpected AI service error occurred.' };
  }
  const msg = error.message;
  if (msg.includes('api key') || msg.includes('Unauthorized') || msg.includes('401')) {
    return { status: 401, message: 'Invalid Groq API key. Please check your key in Settings > Secrets.' };
  }
  if (msg.includes('timed out')) {
    return { status: 504, message: 'AI request timed out. Please try again.' };
  }
  return { status: 500, message: msg };
}
