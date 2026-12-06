<script>
	import { onMount, tick } from 'svelte';
	import {
		ACTION_TEXTS,
		CHAT_FALLBACKS,
		IDEA_FALLBACKS,
		N_SUGGESTIONS,
		PRACTICE_IDEA,
		SUGGESTION_POINTS
	} from '#lib/study/config.js';
	import { chatReply, generateIdea } from '#lib/study/llm.js';
	import { saveSession } from '#lib/study/state.svelte.js';

	let { session, practice = false, onFinish } = $props();

	const N = practice ? 1 : N_SUGGESTIONS;
	const POINTS = practice ? [1] : SUGGESTION_POINTS;

	let logEl = $state(null);
	let taEl = $state(null);
	let rows = $state([]);
	let options = $state(null);
	let thinking = $state(false);
	let lock = $state(false);
	let notesOpen = $state(false);
	let k = $state(0);
	let u = $state(0);
	let nextId = 0;
	let pr = null;
	let hist = [];

	const notes = $derived(session.sugg.filter((s) => s.adopted));
	const canFinish = $derived(k >= N && !lock);

	// Practice suggestions are never stored with the study data.
	const suggestions = practice ? [] : session.sugg;

	const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

	function scrollSoon() {
		requestAnimationFrame(() => {
			if (logEl) logEl.scrollTop = logEl.scrollHeight;
		});
	}

	async function say(role, text) {
		rows.push({ id: nextId++, r: role, t: '' });
		// Read back through the reactive array so mutations are tracked.
		const row = rows[rows.length - 1];

		hist.push({ r: role === 'u' ? 'user' : 'ai', t: text });
		if (!practice) {
			session.msgs.push({ r: role, t: text, ts: Date.now() });
			saveSession(session);
		}

		if (role === 'u') {
			row.t = text;
			scrollSoon();
		} else {
			for (const word of text.split(/(\s+)/)) {
				row.t += word;
				scrollSoon();
				if (word.trim()) await sleep(24);
			}
		}
	}

	function expire() {
		if (pr && !pr.exposed) {
			pr.expired = true;
			pr = null;
		}
		options = null;
	}

	async function showSuggestion(r, idea) {
		lock = true;
		options = null;
		thinking = true;
		await sleep(700);
		thinking = false;

		r.exposed = true;
		r.shownAt = Date.now();
		saveSession(session);
		await say('ai', 'Here’s another idea you could consider: ' + idea);

		lock = false;
		options = [
			{ label: 'Add it to my project notes', run: () => finishSuggestion(r, true) },
			{ label: 'Skip this one', run: () => finishSuggestion(r, false) }
		];
	}

	async function finishSuggestion(r, adopted) {
		options = null;
		r.adopted = adopted;
		r.respAt = Date.now();
		pr = null;
		saveSession(session);

		await say('u', adopted ? 'Add it to my project notes' : 'Skip this one');
		await say(
			'ai',
			adopted
				? 'Done, I’ve added it to your notes. What else would you like to work on?'
				: 'No problem, let’s leave that out. What would you like to focus on next?'
		);
	}

	async function point(idea) {
		suggestions.push({
			id: 'S' + (k + 1),
			level: k + 1,
			text: idea,
			cond: session.cond,
			pointAt: Date.now(),
			exposed: false,
			adopted: null
		});
		// Use the reactive proxy, not the raw object that was pushed.
		const r = suggestions[suggestions.length - 1];
		if (!practice) saveSession(session);
		k++;

		if (session.cond === 'C') {
			await showSuggestion(r, idea);
		} else if (session.cond === 'B') {
			thinking = true;
			await sleep(800);
			thinking = false;
			await say('ai', 'Would you like another idea?');
			pr = r;
			options = [
				{
					label: 'Yes, please',
					run: async () => {
						options = null;
						r.requestAt = Date.now();
						await say('u', 'Yes, please');
						await showSuggestion(r, idea);
					}
				},
				{
					label: 'Not right now',
					run: async () => {
						options = null;
						r.declinedOffer = true;
						pr = null;
						await say('u', 'Not right now');
						await say('ai', 'Sure, let’s keep going. What’s on your mind?');
					}
				}
			];
		} else {
			pr = r;
			options = [
				{
					label: '✦ Get another idea',
					run: () => {
						options = null;
						r.requestAt = Date.now();
						showSuggestion(r, idea);
					}
				}
			];
		}
	}

	function cleanIdea(text) {
		return text
			.trim()
			.replace(/^["“]|["”]$/g, '')
			.replace(/^(?:you could consider|consider)\b[:\s]*/i, '')
			.replace(/^[:\-–—\s]+/, '')
			.replace(/\.$/, '');
	}

	async function send() {
		if (lock || !taEl) return;
		const text = taEl.value.trim();
		if (!text) return;

		taEl.value = '';
		grow();
		expire();

		await say('u', text);
		u++;
		lock = true;
		thinking = true;

		const isPoint = POINTS[k] === u && k < N;
		const fallback = CHAT_FALLBACKS[u % 3];

		const [chat, idea] = await Promise.all([
			chatReply({ project: session.init.goal, history: hist, practice }),
			isPoint && !practice
				? generateIdea({
						project: session.init.goal,
						requirements: session.init.reqs,
						level: k
					})
				: Promise.resolve(null)
		]);

		thinking = false;

		let reply = fallback;
		if (chat.ok) {
			reply = chat.text;
			session.llm = true;
		}

		await say('ai', reply);
		lock = false;

		if (isPoint) {
			let ideaText = PRACTICE_IDEA;
			if (!practice) {
				if (idea?.ok) {
					ideaText = cleanIdea(idea.text);
					session.llm = true;
				} else {
					ideaText = IDEA_FALLBACKS[k];
				}
			}
			await sleep(500);
			await point(ideaText);
		}

		lock = false;
		taEl?.focus();
	}

	function grow() {
		if (!taEl) return;
		taEl.style.height = 'auto';
		taEl.style.height = taEl.scrollHeight + 'px';
	}

	function finish() {
		expire();
		onFinish();
	}

	onMount(() => {
		if (!practice && session.msgs.length) {
			// Resume: replay the stored transcript without re-animating it.
			hist = session.msgs.map((m) => ({ r: m.r, t: m.t }));
			for (const m of session.msgs) {
				rows.push({ id: nextId++, r: m.r, t: m.t });
			}
			k = session.sugg.length;
			u = session.msgs.filter((m) => m.r === 'u' && !ACTION_TEXTS.has(m.t)).length;
			tick().then(scrollSoon);
		} else {
			say(
				'ai',
				practice
					? 'Hi! This is just a practice round. Tell me about a small birthday party you might plan, and I’ll chat with you about it.'
					: 'Thanks for sharing your project: “' +
							session.init.goal.slice(0, 200) +
							'”. Where would you like to start?'
			);
		}

		grow();
		taEl?.focus();
	});
</script>

<div class="app">
	<div class="col">
		<div class="bar">
			<span>{practice ? 'Practice chat' : 'Project chat'}</span>
			{#if !practice}
				<button id="nbtn" onclick={() => (notesOpen = !notesOpen)}>Notes</button>
			{/if}
			<button class="pri" hidden={!canFinish} onclick={finish}>
				{practice ? 'Start the real task' : 'Finish task'}
			</button>
		</div>

		<div class="log" bind:this={logEl}>
			{#each rows as row (row.id)}
				<div class="row" class:u={row.r === 'u'} class:ai={row.r === 'ai'}>
					{#if row.r === 'ai'}<div class="av">✦</div>{/if}
					<div class="b">{row.t}</div>
				</div>
			{/each}

			{#if thinking}
				<div class="row ai">
					<div class="av">✦</div>
					<div class="dots"><i></i><i></i><i></i></div>
				</div>
			{/if}

			{#if options}
				<div class="opts">
					{#each options as option (option.label)}
						<button onclick={option.run}>{option.label}</button>
					{/each}
				</div>
			{/if}
		</div>

		<div class="comp">
			<div class="cbox">
				<textarea
					bind:this={taEl}
					rows="1"
					placeholder={practice
						? 'Message the assistant…'
						: 'Message the assistant about your project…'}
					oninput={grow}
					onkeydown={(e) => {
						if (e.key === 'Enter' && !e.shiftKey) {
							e.preventDefault();
							send();
						}
					}}></textarea>
				<button class="send" aria-label="Send" onclick={send}>↑</button>
			</div>
		</div>
	</div>

	{#if !practice}
		<aside class:on={notesOpen}>
			<h3>Project notes</h3>
			<div class="box"><b>Your idea</b>{session.init.goal || ''}</div>
			<div class="box"><b>Requirements</b>{session.init.reqs || ''}</div>
			<h3>Added from chat</h3>
			{#each notes as note (note.id)}
				<div class="box nw">{note.text}</div>
			{/each}
		</aside>
	{/if}
</div>
