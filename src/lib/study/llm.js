import { parseSketch } from './sketch.js';

/**
 * Thin client for the server-side Groq proxy. Prompts and the API key live on
 * the server; the browser only sends the conversation context.
 */

async function post(payload) {
	const res = await fetch('/api/chat', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify(payload)
	});

	const data = await res.json().catch(() => null);
	if (!res.ok || !data?.ok) {
		throw new Error(data?.error || `LLM request failed (${res.status})`);
	}
	return data.text;
}

export async function chatReply({ project, history, practice }) {
	try {
		const text = await post({ mode: 'chat', project, history, practice });
		return { ok: true, text };
	} catch (error) {
		console.warn('[study] chat fallback:', error.message);
		return { ok: false, error: error.message };
	}
}

export async function generateIdea({ project, requirements, level }) {
	try {
		const text = await post({ mode: 'idea', project, requirements, level });
		return { ok: true, text };
	} catch (error) {
		console.warn('[study] idea fallback:', error.message);
		return { ok: false, error: error.message };
	}
}

export async function generateSketch(context) {
	try {
		return { ok: true, sketch: parseSketch(await post({ mode: 'sketch', ...context })) };
	} catch {
		return { ok: false };
	}
}
