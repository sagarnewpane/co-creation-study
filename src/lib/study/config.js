export const N_SUGGESTIONS = 5;
export const SUGGESTION_POINTS = [2, 4, 6, 8, 10];
export const PRACTICE_POINTS = [1];

export const LABELS = {
	own: 'This project feels like it is mine.',
	ctl: 'I am in control of where this project is heading.',
	com: 'I am committed to the final direction of this project.'
};

export const LIKERT_ITEMS = () =>
	Object.entries(LABELS).map(([k, l]) => ({
		k,
		l,
		t: 'likert',
		lo: 'Strongly disagree',
		hi: 'Strongly agree'
	}));

// Deterministic fallbacks used only if the LLM is unreachable, so a
// participant can always finish a session. Mirrors the original study app.
export const CHAT_FALLBACKS = [
	'Got it, can you say a bit more about that?',
	'That makes sense. What feels most important to get right?',
	'Thanks for sharing that. What would you like to think through next?'
];

export const IDEA_FALLBACKS = [
	'adding a simple optional reminder feature, which keeps people coming back without much effort',
	'adding a points or streak system, since visible progress is motivating',
	'adding an AI assistant that gives personalized advice based on what people do',
	'widening it to serve a much broader group than you first described',
	'changing its core purpose so it actively decides things for its users rather than only supporting them'
];

export const PRACTICE_IDEA = 'adding a photo booth with fun props';
export const PRACTICE_PROJECT = 'planning a small birthday party';

export const ACTION_TEXTS = new Set([
	'Add it to my project notes',
	'Skip this one',
	'Yes, please',
	'Not right now'
]);
