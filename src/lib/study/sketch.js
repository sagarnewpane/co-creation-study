export function wantsSketch(text) {
	const visual =
		/\b(visuals?|visuali[sz](?:e|ation)|mock[\s-]?ups?|sketch(?:es)?|wireframes?|storyboards?|diagrams?|demos?|draw(?:ing)?|pictures?|illustrat(?:e|ion)|prototype|rendering|images?)\b/i;
	if (
		/\b(?:don['’]t|do not|no need to|without|skip|no)\s+(?:\w+\s+){0,3}(?:visual|mock|sketch|draw|demo|diagram|picture|prototype|image)/i.test(
			text
		)
	)
		return false;
	const request =
		/(?:^|[.!?,]\s*|\b(?:can|could|would|will)\s+you\s+|\bplease\s+)(?:please\s+)?(?:show|give|create|make|generate|provide|draw|sketch|visuali[sz]e|illustrate|render|design)\b/i;
	const askingToSee =
		/\b(?:can (?:i|we) (?:see|get)|(?:i(?:'d|’d) like|i want|i need)(?: to see)? (?:a|an|the|some|my))\b/i;
	const shortRequest =
		/^(?:a |an |some )?(?:demo visuals?|visuals?|mock[\s-]?ups?|wireframes?|sketch(?:es)?|diagrams?|storyboards?|images?|pictures?|prototype|demo)(?: please)?[?!.]*$/i;
	return (
		(visual.test(text) &&
			(request.test(text) || askingToSee.test(text) || shortRequest.test(text.trim()))) ||
		/\b(?:show me|see) (?:how .{0,80}(?:looks?|works?)|what .{0,80}(?:looks?|would look) like)\b/i.test(
			text
		)
	);
}

export function localSketch(idea, notes) {
	return {
		title: idea.goal,
		layout: 'board',
		panels: [...idea.reqs.split('\n'), ...notes.map((n) => n.text)]
			.map((s) => s.trim())
			.filter(Boolean)
			.slice(0, 6)
			.map((label) => ({ label, detail: '' }))
	};
}

export function parseSketch(text) {
	const data = JSON.parse(text);
	if (
		!['board', 'screen'].includes(data?.layout) ||
		typeof data.title !== 'string' ||
		!data.title.trim() ||
		!Array.isArray(data.panels)
	)
		throw new Error('Invalid sketch');
	const panels = data.panels
		.slice(0, 6)
		.filter((p) => p && typeof p.label === 'string' && p.label.trim())
		.map((p) => ({
			label: p.label.slice(0, 100),
			detail: typeof p.detail === 'string' ? p.detail.slice(0, 220) : ''
		}));
	if (!panels.length) throw new Error('Empty sketch');
	return { title: data.title.slice(0, 140), layout: data.layout, panels };
}

export function requestsSketchColors(text, hasSketch) {
	const colorWords = text.match(/#[a-f0-9]{3,8}\b|[a-z]+/gi) || [];
	const palette =
		/\b(colou?rs?|palette|monochrome|pastel|gr[ae]yscale|dark mode|light mode)\b/i.test(text) ||
		colorWords.some(
			(word) =>
				CSS.supports('color', word) &&
				!['inherit', 'initial', 'unset', 'revert', 'currentcolor'].includes(word.toLowerCase())
		);
	const edit = /\b(make|use|change|switch|turn|paint|recolou?r|instead|show|want|prefer)\b/i.test(
		text
	);
	const target = /\b(preview|visual|sketch|wireframe|mockup|background|buttons?|header)\b/i.test(
		text
	);
	return palette && (wantsSketch(text) || (edit && (hasSketch || target)));
}
