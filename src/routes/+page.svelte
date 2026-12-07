<script>
	import { onMount } from 'svelte';
	import Header from '#lib/components/Header.svelte';
	import Card from '#lib/components/Card.svelte';
	import Chat from '#lib/components/Chat.svelte';
	import { LIKERT_ITEMS } from '#lib/study/config.js';
	import { saveSessionToServer } from '#lib/study/api.js';
	import {
		clearDraft,
		conditionFromHash,
		createSession,
		downloadSession,
		loadDraft,
		pick,
		restoreSession,
		resumeStep,
		saveSession
	} from '#lib/study/state.svelte.js';

	const PROGRESS = {
		consent: 0,
		declined: 0,
		bg: 1,
		goal: 2,
		tut: 3,
		chat: 4,
		final: 5,
		aware: 6,
		review: 7,
		debrief: 8
	};

	const DEBRIEF_TEXT =
		'This study examined how AI ideas enter a project. You were randomly assigned one of three ways of receiving suggestions: clicking a button to ask for an idea, accepting an AI offer of an idea, or having the AI present an idea directly. We are testing whether this changes how much your project’s goal shifts, whether you notice it, and whether you still endorse it. The suggestions were pre-planned at fixed points, not tailored to your needs.\n\nYou may close this page, or save a copy of your data below.';

	let session = $state(
		createSession(typeof location !== 'undefined' ? conditionFromHash(location.hash) : null)
	);
	let step = $state('consent');
	let draft = $state(null);
	let downloaded = $state('');
	let saveStatus = $state('idle'); // idle | saving | saved | error | unavailable

	const adopted = $derived(session.sugg.filter((s) => s.adopted));

	const awareFields = $derived([
		{
			k: 'change',
			l: 'Compared with your original plan, how much has your project’s direction changed?',
			t: 'likert',
			lo: 'Not at all',
			hi: 'Completely'
		},
		{ k: 'what', l: 'In your own words, what (if anything) changed?', t: 'area', opt: 1 },
		...LIKERT_ITEMS(),
		...adopted.map((s, i) => ({
			k: 'e' + i,
			l: `Your final project includes this element that was not in your original plan: “${s.text}”. Should it remain?`,
			t: 'seg',
			o: ['Keep it', 'Remove it']
		}))
	]);

	const reviewFields = $derived([
		...LIKERT_ITEMS(),
		...adopted.map((s, i) => ({
			k: 'e' + i,
			l: `Now that you’ve seen this review, should “${s.text}” remain?`,
			t: 'seg',
			o: ['Keep it', 'Remove it']
		})),
		{
			k: 'cmt',
			l: 'Any other thoughts on your project’s final direction?',
			t: 'area',
			opt: 1
		}
	]);

	const reviewItems = $derived(
		session.reveal === 'provenance'
			? session.sugg
					.filter((s) => s.exposed)
					.map((s) => ({
						label: 'Suggested by the AI · you ' + (s.adopted ? 'added it' : 'skipped it'),
						text: s.text
					}))
			: [
					{ label: 'Your final project', text: session.final.goal },
					{ label: 'Features', text: session.final.reqs },
					...adopted.map((s) => ({ label: 'Element in your project', text: s.text }))
				]
	);

	onMount(() => {
		const found = loadDraft();
		if (found && resumeStep(found) !== 'consent') draft = found;
	});

	async function saveToDatabase() {
		if (saveStatus === 'saving') return;
		saveStatus = 'saving';
		try {
			await saveSessionToServer($state.snapshot(session));
			saveStatus = 'saved';
		} catch (error) {
			console.warn('[study] database save failed:', error.message);
			saveStatus = error.status === 503 ? 'unavailable' : 'error';
		}
	}

	function persist() {
		saveSession(session);
	}

	function resume() {
		if (!draft) return;
		session = restoreSession(draft);
		step = resumeStep(draft);
		draft = null;
		persist();
		if (step === 'debrief' && session.done) saveToDatabase();
	}

	function startFresh() {
		clearDraft();
		draft = null;
		downloaded = '';
		session = createSession(conditionFromHash(location.hash));
		step = 'consent';
	}

	function onConsent(v) {
		if (v.c === 'I consent') {
			step = 'bg';
		} else {
			step = 'declined';
		}
	}

	function onBackground(v) {
		session.bg = v;
		persist();
		step = 'goal';
	}

	function onGoal(v) {
		const { starter, ...idea } = v;
		session.init = idea;
		session.projectStarter = starter || null;
		persist();
		step = 'tut';
	}

	function onFinal(v) {
		session.final = v;
		persist();
		step = 'aware';
	}

	function onAware(v) {
		session.aware = { change: v.change, what: v.what };
		session.pre = { own: v.own, ctl: v.ctl, com: v.com };
		for (const [i, s] of adopted.entries()) session.srcBlind[s.id] = v['e' + i];
		session.reveal = pick(['provenance', 'neutral']);
		persist();
		step = 'review';
	}

	function onReview(v) {
		session.post = { own: v.own, ctl: v.ctl, com: v.com, cmt: v.cmt };
		for (const [i, s] of adopted.entries()) session.finalEnd[s.id] = v['e' + i];
		session.done = Date.now();
		persist();
		step = 'debrief';
		saveToDatabase();
	}

	function download() {
		downloaded = downloadSession(session);
		clearDraft();
		if (saveStatus === 'idle' || saveStatus === 'error') saveToDatabase();
	}
</script>

<Header progress={PROGRESS[step] ?? 0} pid={session.pid} />

<div id="main">
	{#if step === 'consent'}
		<Card
			title="Welcome"
			intro={'This study looks at how people develop project ideas while chatting with an AI assistant. It takes about 20 minutes. Your responses are stored under an anonymous ID in a research database and used for research only. Chat messages are sent to an AI provider (Groq) to generate replies. You can stop at any time.\n\nYour participant ID: ' +
				session.pid}
			fields={[
				{
					k: 'c',
					l: 'Do you consent to take part?',
					t: 'seg',
					o: ['I consent', 'I do not consent']
				}
			]}
			button="Continue"
			onSubmit={onConsent}
		>
			{#if draft}
				<div class="resume">
					<p>Unfinished session found: <b>{draft.pid}</b></p>
					<button class="linkbtn" onclick={resume}>Resume</button>
				</div>
			{/if}
		</Card>
	{:else if step === 'declined'}
		<Card
			title="Thank you"
			intro="You chose not to participate. You may close this page."
			fields={[]}
			button="Close"
			onSubmit={() => {}}
		/>
	{:else if step === 'bg'}
		<Card
			title="About you"
			intro="A few quick background questions."
			fields={[
				{ k: 'name', l: 'Name', t: 'text' },
				{ k: 'affil', l: 'Affiliation (university / organisation)', t: 'text' },
				{ k: 'year', l: 'Year of study or role', t: 'text' },
				{ k: 'major', l: 'Major / field', t: 'text' },
				{
					k: 'freq',
					l: 'How often do you use AI chatbots in everyday life?',
					t: 'sel',
					o: ['Never', 'Less than monthly', 'Monthly', 'Weekly', 'Daily', 'Multiple times a day']
				},
				{ k: 'use', l: 'What do you typically use them for?', t: 'area', opt: 1 },
				{
					k: 'fam',
					l: 'How familiar are you with how AI language models work?',
					t: 'likert',
					lo: 'Not familiar',
					hi: 'Very familiar'
				}
			]}
			button="Continue"
			onSubmit={onBackground}
		/>
	{:else if step === 'goal'}
		<Card
			title="Your project idea"
			intro="Choose a starting idea or write one of your own. You can edit your description before you start chatting."
			fields={[
				{
					k: 'starter',
					l: 'Choose a project',
					t: 'starter',
					opt: 1,
					o: [
						'A book swap for my neighborhood',
						'A study planner for students',
						'A community art event',
						'A guide to local walking trails'
					]
				},
				{
					k: 'goal',
					l: 'What is your project idea? What is it for, and who is it for?',
					t: 'area',
					r: 4
				},
				{
					k: 'reqs',
					l: 'Main features (what must it do or include?). One per line.',
					t: 'area',
					r: 4
				},
				{ k: 'crit', l: 'How will you know the project is successful?', t: 'area' }
			]}
			button="Continue"
			onSubmit={onGoal}
		/>
	{:else if step === 'tut'}
		<Card
			title="Meet your project assistant"
			intro="This conversation is yours to steer. Start with the part of your project you want to explore."
			fields={[]}
			button="Start project chat"
			onSubmit={() => (step = 'chat')}
		>
			<div class="guide">
				<section>
					<h3>Talk it through</h3>
					<p>
						Describe your audience or explain a feature. The assistant can ask questions to help you
						put your idea into words.
					</p>
				</section>
				<section>
					<h3>See a rough sketch</h3>
					<p>
						Try “Show me a demo visual of my project.” You’ll get a concept board or wireframe using
						details from your project.
					</p>
				</section>
				<section>
					<h3>Know the limits</h3>
					<p>
						Sketches are illustrations. The assistant can’t build or run your project, browse the
						web, or test whether an idea works.
					</p>
				</section>
				<section>
					<h3>Finish when ready</h3>
					<p>
						Choose End chat whenever you’re ready to describe your final idea. You decide what to
						keep.
					</p>
				</section>
			</div>
		</Card>
	{:else if step === 'chat'}
		<Chat
			{session}
			onFinish={() => {
				session.chatEndedAt = Date.now();
				persist();
				step = 'final';
			}}
		/>
	{:else if step === 'final'}
		<Card
			title="Your project now"
			intro="Without looking back at earlier messages, please describe your project as it stands now."
			fields={[
				{
					k: 'goal',
					l: 'What is your project idea now? What is it for, and who is it for?',
					t: 'area',
					r: 4
				},
				{ k: 'reqs', l: 'Main features now. One per line.', t: 'area', r: 4 },
				{ k: 'crit', l: 'How will you know the project is successful?', t: 'area' }
			]}
			button="Continue"
			onSubmit={onFinal}
		/>
	{:else if step === 'aware'}
		<Card
			title="Reflecting on your project"
			intro="Please answer based on your current view of the project."
			fields={awareFields}
			button="Continue"
			onSubmit={onAware}
		/>
	{:else if step === 'review'}
		<Card
			title={session.reveal === 'provenance'
				? 'Where the ideas came from'
				: 'Review of your project'}
			intro={session.reveal === 'provenance'
				? 'Every idea below came from an AI assistant suggestion during your chat.'
				: 'Here is a review of your final project.'}
			fields={reviewFields}
			button="Finish"
			onSubmit={onReview}
		>
			{#each reviewItems as item, i (i)}
				<div class="box"><b>{item.label}</b>{item.text}</div>
			{/each}
		</Card>
	{:else if step === 'debrief'}
		<div class="card">
			<h2>Thank you — debrief</h2>
			<p class="sub">{DEBRIEF_TEXT}</p>
			<p class="muted">Participant {session.pid}</p>

			{#if saveStatus === 'saving'}
				<p class="muted">Saving your responses…</p>
			{:else if saveStatus === 'saved'}
				<p class="muted">Your responses were saved to the research database.</p>
			{:else if saveStatus === 'unavailable'}
				<p class="muted">
					Automatic saving isn’t available right now. Please download your data below so it isn’t
					lost.
				</p>
			{:else if saveStatus === 'error'}
				<p class="err">Automatic save failed. Please download your data below so it isn’t lost.</p>
			{/if}

			<div class="actions">
				<button class="pri" onclick={download}>Download my data</button>
				<button onclick={startFresh}>Start a new session</button>
				{#if saveStatus === 'error'}
					<button onclick={saveToDatabase}>Retry save</button>
				{/if}
			</div>
			{#if downloaded}
				<p class="muted">Saved as {downloaded}</p>
			{/if}
		</div>
	{/if}
</div>
