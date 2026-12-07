import { defineEnvVars } from '@sveltejs/kit/env';

/**
 * Server-side environment variables, validated at startup.
 * Docs: https://svelte.dev/docs/kit/environment-variables
 */
export const variables = defineEnvVars({
	GROQ_API_KEY: {
		description: 'Groq API key. Server-side only — never expose this to the browser.',
		schema: (value) => value ?? ''
	},
	GROQ_MODEL: {
		description: 'Groq model ID (default: openai/gpt-oss-120b).',
		schema: (value) => value || 'openai/gpt-oss-120b'
	},
	GROQ_BASE_URL: {
		description: 'Override the Groq API base URL (useful for proxies or tests).',
		schema: (value) => value || 'https://api.groq.com/openai/v1'
	},
	SUPABASE_URL: {
		description: 'Supabase project URL, e.g. https://<ref>.supabase.co.',
		schema: (value) => value || ''
	},
	SUPABASE_SECRET_KEY: {
		description: 'Supabase secret key (sb_secret_...). Server-side only; bypasses RLS.',
		schema: (value) => value || ''
	}
});
