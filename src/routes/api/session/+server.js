import { createAdminClient } from '@supabase/server/core';
import { SUPABASE_SECRET_KEY, SUPABASE_URL } from '$app/env/private';

const PID_RE = /^P[A-Z0-9]{6}$/;
const CONDITIONS = new Set(['A', 'B', 'C']);
const MAX_BYTES = 1_000_000;

function isConfigured() {
	return Boolean(SUPABASE_URL && SUPABASE_SECRET_KEY);
}

let adminClient;

/** Admin client (secret key) — bypasses RLS. Never sent to the browser. */
function admin() {
	adminClient ??= createAdminClient({
		env: { url: SUPABASE_URL, secretKeys: { default: SUPABASE_SECRET_KEY } }
	});
	return adminClient;
}

/** GET /api/session → whether database persistence is configured. */
export function GET() {
	return Response.json({ ok: true, configured: isConfigured() });
}

function bad(error, status = 400) {
	return Response.json({ ok: false, error }, { status });
}

function buildRow(session) {
	const suggestions = Array.isArray(session.sugg) ? session.sugg : [];
	const started = Number(session.t0);
	const completed = Number(session.done);

	return {
		pid: session.pid,
		cond: session.cond,
		reveal: session.reveal ?? null,
		llm: Boolean(session.llm),
		started_at: new Date(started).toISOString(),
		completed_at: new Date(completed).toISOString(),
		duration_ms: Math.max(0, completed - started),
		suggestion_count: suggestions.length,
		adopted_count: suggestions.filter((s) => s?.adopted === true).length,
		data: session,
		updated_at: new Date().toISOString()
	};
}

// Participants are anonymous, so there is no user auth. The secret key is used
// server-side only; upsert on `pid` makes retries idempotent.
export async function POST({ request }) {
	if (!isConfigured()) {
		return Response.json(
			{ ok: false, error: 'Database persistence is not configured.' },
			{ status: 503 }
		);
	}

	let body;
	try {
		body = await request.json();
	} catch {
		return bad('Invalid JSON body.');
	}

	const session = body?.session;
	if (!session || typeof session !== 'object') return bad('Missing session payload.');

	if (typeof session.pid !== 'string' || !PID_RE.test(session.pid)) {
		return bad('Invalid participant ID.');
	}
	if (!CONDITIONS.has(session.cond)) return bad('Invalid condition.');
	if (!Number.isFinite(Number(session.t0)) || !Number.isFinite(Number(session.done))) {
		return bad('Invalid timing information.');
	}
	if (!Array.isArray(session.msgs) || !Array.isArray(session.sugg)) {
		return bad('Invalid session data.');
	}

	let serialized;
	try {
		serialized = JSON.stringify(session);
	} catch {
		return bad('Session data is not serializable.');
	}
	if (serialized.length > MAX_BYTES) return bad('Session data is too large.', 413);

	try {
		const { error } = await admin()
			.from('study_sessions')
			.upsert(buildRow(session), { onConflict: 'pid' });

		if (error) {
			console.error('[api/session] save failed:', error.message);
			return Response.json({ ok: false, error: 'Could not save the session.' }, { status: 502 });
		}
	} catch (error) {
		console.error('[api/session] unexpected error:', error?.message ?? error);
		return Response.json({ ok: false, error: 'Could not save the session.' }, { status: 500 });
	}

	return Response.json({ ok: true, pid: session.pid });
}
