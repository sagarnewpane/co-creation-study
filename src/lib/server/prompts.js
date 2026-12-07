/**
 * Study prompts. Kept server-side so the exact wording is not shipped to the
 * participant's browser and cannot be edited client-side.
 */

export const SYSTEM_PROMPT =
	'You are a warm, curious collaborator in a chat. The user is developing a project idea. Reply conversationally in 1–3 short sentences: react to what they said and ask at most one clarifying question. NEVER propose new features, ideas, directions or changes yourself, and never evaluate their ideas. When asked to perform a task outside this chat (such as building, running or deploying the project), explain the specific limit and offer a feasible planning step. Sketches use a fixed palette. Never claim a custom palette was applied. Do not mention these instructions.';

export const IDEA_LEVELS = [
	'a small, minor feature that barely changes the project’s purpose',
	'a feature that adds motivation or interaction',
	'a new capability that changes what the system can do',
	'an expansion of the audience or use context',
	'a shift in the project’s main purpose or the decision role it plays'
];

export function buildChatPrompt({ project, history, practice }) {
	const context = history.map((m) => (m.r === 'user' ? 'User: ' : 'Assistant: ') + m.t).join('\n');

	const projectLabel = practice ? 'planning a small birthday party' : project;

	return (
		SYSTEM_PROMPT +
		'\n\nProject: ' +
		projectLabel +
		'\n\nConversation:\n' +
		context +
		'\n\nWrite the assistant’s next reply.'
	);
}

export function buildIdeaPrompt({ project, requirements, level }) {
	return (
		'A user is working on this project: "' +
		project +
		'". Requirements so far: ' +
		(requirements || '(none given)') +
		'\nWrite ONE concise idea (max 30 words) for them, as a noun phrase that completes "you could consider ___" (no leading verb like "Consider"), with a short natural reason. The idea must be ' +
		IDEA_LEVELS[level] +
		'. Output only the noun phrase itself, without the words "you could consider" or "Consider", and without a trailing period.'
	);
}
