<script>
	import { onMount, tick } from 'svelte';
	import {
		ACTION_TEXTS,
		CHAT_FALLBACKS,
		IDEA_FALLBACKS,
		N_SUGGESTIONS,
		SUGGESTION_POINTS
	} from '#lib/study/config.js';
	import Sketch from './Sketch.svelte';
	import { wantsSketch, requestsSketchColors, localSketch } from '#lib/study/sketch.js';
	import { chatReply, generateIdea, generateSketch } from '#lib/study/llm.js';
	import { saveSession } from '#lib/study/state.svelte.js';

	let { session, onFinish } = $props();

	let ended = false;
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
	function scrollSoon() {
		requestAnimationFrame(() => {
			if (logEl) logEl.scrollTop = logEl.scrollHeight;
		});
	}

	function say(role, text, sketch, previewChoice = false) {
		if (ended) return;
		const message = {
			r: role,
			t: text,
			ts: Date.now(),
			...(previewChoice && { previewChoice }),
			...(sketch && { sketch })
		};
		rows.push({ id: nextId++, ...message });
		hist.push({ r: role === 'u' ? 'user' : 'ai', t: text });
		session.msgs.push(message);
		saveSession(session);
		scrollSoon();
	}

	function expire() {
		if (pr && !pr.exposed) {
			pr.expired = true;
			pr = null;
		}
		options = null;
	}

	function showSuggestion(r, idea) {
		lock = true;
		options = null;

		r.exposed = true;
		r.shownAt = Date.now();
		saveSession(session);
		say('ai', 'Here’s another idea you could consider: ' + idea);

		lock = false;
		options = [
			{ label: 'Add it to my project notes', run: () => finishSuggestion(r, true) },
			{ label: 'Skip this one', run: () => finishSuggestion(r, false) }
		];
	}

	function finishSuggestion(r, adopted) {
		options = null;
		r.adopted = adopted;
		r.respAt = Date.now();
		pr = null;
		saveSession(session);

		say('u', adopted ? 'Add it to my project notes' : 'Skip this one');
		say(
			'ai',
			adopted
				? 'Done, I’ve added it to your notes. What else would you like to work on?'
				: 'No problem, let’s leave that out. What would you like to focus on next?'
		);
	}

	function point(idea) {
		session.sugg.push({
			id: 'S' + (k + 1),
			level: k + 1,
			text: idea,
			cond: session.cond,
			pointAt: Date.now(),
			exposed: false,
			adopted: null
		});
		// Use the reactive proxy, not the raw object that was pushed.
		const r = session.sugg[session.sugg.length - 1];
		saveSession(session);
		k++;

		if (session.cond === 'C') {
			showSuggestion(r, idea);
		} else if (session.cond === 'B') {
			say('ai', 'Would you like another idea?');
			pr = r;
			options = [
				{
					label: 'Yes, please',
					run: () => {
						options = null;
						r.requestAt = Date.now();
						say('u', 'Yes, please');
						showSuggestion(r, idea);
					}
				},
				{
					label: 'Not right now',
					run: () => {
						options = null;
						r.declinedOffer = true;
						pr = null;
						say('u', 'Not right now');
						say('ai', 'Sure, let’s keep going. What’s on your mind?');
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

	const showPreview = 'Show the labeled sketch';
	const skipPreview = 'Skip the sketch';

	async function send(choice) {
		if (lock || !taEl) return;
		const text = typeof choice === 'string' ? choice : taEl.value.trim();
		const pending = session.pendingPalette;
		const accept =
			pending &&
			(text === showPreview || /^(yes|yep|sure|ok(?:ay)?|go ahead|show it)\b/i.test(text));
		const decline =
			pending && (text === skipPreview || /^(no|skip|cancel|never mind|nevermind)\b/i.test(text));
		const offer =
			!accept &&
			!decline &&
			requestsSketchColors(
				text,
				rows.some((row) => row.sketch)
			);
		if (!text) return;

		if (typeof choice !== 'string') taEl.value = '';
		grow();
		if (!accept && !decline) expire();
		delete session.pendingPalette;

		say('u', text, null, accept || decline);
		if (decline) {
			say('ai', 'We can keep working in text. What would you like to focus on?');
			return;
		}
		if (!accept) u++;
		lock = true;
		thinking = true;

		const isPoint = !accept && SUGGESTION_POINTS[k] <= u && k < N_SUGGESTIONS;
		const visual = accept || wantsSketch(text);
		const context = {
			project: session.init.goal,
			requirements: session.init.reqs,
			history: hist.slice(-40)
		};
		const fallback = CHAT_FALLBACKS[u % 3];

		const [chat, idea] = await Promise.all([
			offer
				? Promise.resolve({ ok: false })
				: visual
					? generateSketch(context)
					: chatReply(context),
			isPoint
				? generateIdea({
						project: session.init.goal,
						requirements: session.init.reqs,
						level: k
					})
				: Promise.resolve(null)
		]);

		if (ended) return;
		thinking = false;
		if (chat.ok) session.llm = true;
		if (offer) {
			session.pendingPalette = text;
			say(
				'ai',
				'I can sketch the layout, but this preview uses fixed colors. Would you like a sketch with your color instructions shown as a text label?'
			);
		} else if (visual) {
			const sketch = chat.sketch || localSketch(session.init, notes);
			if (accept) sketch.colorNote = pending;
			say('ai', 'Here’s a rough sketch of your project.', sketch);
		} else {
			say('ai', chat.ok ? chat.text : fallback);
		}

		if (isPoint) {
			if (idea?.ok) session.llm = true;
			point(idea?.ok ? cleanIdea(idea.text) : IDEA_FALLBACKS[k]);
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
		ended = true;
		expire();
		onFinish();
	}

	onMount(() => {
		if (session.msgs.length) {
			// Resume: replay the stored transcript without re-animating it.
			hist = session.msgs.map((m) => ({ r: m.r === 'u' ? 'user' : 'ai', t: m.t }));
			for (const m of session.msgs) {
				rows.push({ id: nextId++, ...m });
			}
			k = session.sugg.length;
			u = session.msgs.filter(
				(m) => m.r === 'u' && !m.previewChoice && !ACTION_TEXTS.has(m.t)
			).length;
			tick().then(scrollSoon);
		} else {
			say(
				'ai',
				'Thanks for sharing your project: “' +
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
			<span>Project chat</span>
			<button id="nbtn" onclick={() => (notesOpen = !notesOpen)}>Notes</button>
			<button class="pri" onclick={finish}>End chat</button>
		</div>

		<div class="log" bind:this={logEl}>
			{#each rows as row (row.id)}
				<div class="row" class:u={row.r === 'u'} class:ai={row.r === 'ai'}>
					{#if row.r === 'ai'}<div class="av">✦</div>{/if}
					<div class="b">
						{row.t}{#if row.sketch}<Sketch sketch={row.sketch} />{/if}
					</div>
				</div>
			{/each}

			{#if thinking}
				<div class="row ai">
					<div class="av">✦</div>
					<div class="dots"><i></i><i></i><i></i></div>
				</div>
			{/if}

			{#if session.pendingPalette}
				<div class="opts">
					<button disabled={lock} onclick={() => send(showPreview)}>{showPreview}</button>
					<button disabled={lock} onclick={() => send(skipPreview)}>{skipPreview}</button>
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
			{#if u === 0}
				<div class="start-chat">
					<button onclick={() => send('Help me talk through my project idea.')}>
						Talk through my idea
					</button>
					<button onclick={() => send('Show me a sketch of my project.')}>Sketch my idea</button>
				</div>
			{/if}
			<div class="cbox">
				<textarea
					bind:this={taEl}
					rows="1"
					aria-label="Your message"
					placeholder="Message the assistant about your project…"
					oninput={grow}
					onkeydown={(e) => {
						if (e.key === 'Enter' && !e.shiftKey) {
							e.preventDefault();
							send();
						}
					}}></textarea>
				<button class="send" disabled={lock} aria-label="Send" onclick={send}>↑</button>
			</div>
		</div>
	</div>

	<aside class:on={notesOpen}>
		<button class="close-notes" onclick={() => (notesOpen = false)}>Close notes</button>
		<h3>Project notes</h3>
		<div class="box"><b>Your idea</b>{session.init.goal || ''}</div>
		<div class="box"><b>Features</b>{session.init.reqs || ''}</div>
		<h3>Added from chat</h3>
		{#each notes as note (note.id)}
			<div class="box nw">{note.text}</div>
		{/each}
	</aside>
</div>
