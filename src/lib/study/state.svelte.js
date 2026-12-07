import { browser } from '$app/env';

export const STORAGE_KEY = 'ccs:session';
export const CONDITIONS = ['A', 'B', 'C'];

const EMPTY = {
	bg: {},
	init: {},
	msgs: [],
	sugg: [],
	final: {},
	aware: {},
	pre: {},
	post: {},
	finalEnd: {},
	srcBlind: {},
	llm: false
};

export function pick(list) {
	return list[crypto.getRandomValues(new Uint32Array(1))[0] % list.length];
}

export function conditionFromHash(hash = '') {
	const h = hash.replace(/^#/, '').toUpperCase();
	return CONDITIONS.includes(h) ? h : null;
}

export function createSession(cond) {
	return {
		pid: 'P' + Math.random().toString(36).slice(2, 8).toUpperCase(),
		cond: cond ?? pick(CONDITIONS),
		reveal: null,
		t0: Date.now(),
		...structuredClone(EMPTY),
		updated: Date.now()
	};
}

/** Restore a draft saved in this browser, keeping the same participant ID. */
export function restoreSession(draft) {
	return {
		...structuredClone(EMPTY),
		...draft,
		bg: { ...draft.bg },
		init: { ...draft.init },
		final: { ...draft.final },
		aware: { ...draft.aware },
		pre: { ...draft.pre },
		post: { ...draft.post },
		finalEnd: { ...draft.finalEnd },
		srcBlind: { ...draft.srcBlind },
		msgs: [...(draft.msgs ?? [])],
		sugg: [...(draft.sugg ?? [])]
	};
}

export function saveSession(session) {
	if (!browser) return;
	session.updated = Date.now();
	try {
		localStorage.setItem(STORAGE_KEY, JSON.stringify($state.snapshot(session)));
	} catch {
		// Storage can be unavailable (private mode, quota). The study still works.
	}
}

export function loadDraft() {
	if (!browser) return null;
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return null;
		const draft = JSON.parse(raw);
		return draft && typeof draft.pid === 'string' ? draft : null;
	} catch {
		return null;
	}
}

export function clearDraft() {
	if (!browser) return;
	try {
		localStorage.removeItem(STORAGE_KEY);
	} catch {
		// ignore
	}
}

/** Where a restored session should continue. */
export function resumeStep(s) {
	if (s.done || Object.keys(s.post ?? {}).length) return 'debrief';
	if (Object.keys(s.aware ?? {}).length) return 'review';
	if (s.final?.goal) return 'aware';
	if (s.chatEndedAt) return 'final';
	if (s.msgs?.length || s.sugg?.length) return 'chat';
	if (s.init?.goal) return 'tut';
	if (s.bg?.name) return 'goal';
	return 'consent';
}

export function downloadSession(session) {
	const data = JSON.stringify($state.snapshot(session), null, 2);
	const filename = `study_${session.pid}.json`;
	const url = URL.createObjectURL(new Blob([data], { type: 'application/json' }));
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.append(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
	return filename;
}
