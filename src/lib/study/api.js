/**
 * Persist a completed session to the study database (Supabase) via the
 * server-side proxy. Throws on failure so the UI can offer a retry.
 */
export async function saveSessionToServer(sessionSnapshot) {
	const res = await fetch('/api/session', {
		method: 'POST',
		headers: { 'content-type': 'application/json' },
		body: JSON.stringify({ session: sessionSnapshot })
	});

	const data = await res.json().catch(() => null);
	if (!res.ok || !data?.ok) {
		const error = new Error(data?.error || `Save failed (${res.status})`);
		error.status = res.status;
		throw error;
	}
	return data;
}
