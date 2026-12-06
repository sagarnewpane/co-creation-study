import { GROQ_API_KEY, GROQ_BASE_URL, GROQ_MODEL } from '$app/env/private';

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export function isConfigured() {
	return Boolean(GROQ_API_KEY);
}

export function modelName() {
	return GROQ_MODEL;
}

/**
 * Minimal Groq chat-completions client (OpenAI-compatible endpoint).
 * Retries once on rate limits and transient server errors.
 */
export async function complete({ messages, temperature = 0.7, maxTokens = 400 }) {
	if (!GROQ_API_KEY) throw new Error('GROQ_API_KEY is not set');

	const body = {
		model: GROQ_MODEL,
		messages,
		temperature,
		max_tokens: maxTokens,
		top_p: 1,
		stream: false
	};

	// GPT-OSS models spend tokens on hidden reasoning; keep it low so short
	// conversational replies are not starved of completion tokens.
	if (GROQ_MODEL.startsWith('openai/gpt-oss')) body.reasoning_effort = 'low';

	let lastDetail = '';

	for (let attempt = 0; attempt < 2; attempt++) {
		const res = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
			method: 'POST',
			headers: {
				authorization: `Bearer ${GROQ_API_KEY}`,
				'content-type': 'application/json'
			},
			body: JSON.stringify(body),
			signal: AbortSignal.timeout(20_000)
		});

		if (res.ok) {
			const data = await res.json();
			const text = data?.choices?.[0]?.message?.content?.trim();
			if (!text) throw new Error('Groq returned an empty completion');
			return { text, model: GROQ_MODEL };
		}

		lastDetail = (await res.text()).slice(0, 300);
		if (attempt === 0 && (res.status === 429 || res.status >= 500)) {
			await sleep(800);
			continue;
		}
		throw new Error(`Groq ${res.status}: ${lastDetail}`);
	}

	throw new Error(`Groq request failed: ${lastDetail}`);
}
