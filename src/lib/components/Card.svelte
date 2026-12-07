<script>
	import Field from './Field.svelte';

	let { title, intro = '', fields = [], button = 'Continue', onSubmit, children } = $props();

	let values = $state({});

	let error = $state('');

	function submit() {
		const result = {};
		for (const f of fields) {
			result[f.k] = values[f.k] ?? '';
			if (String(result[f.k]).trim() === '' && !f.opt) {
				error = 'Please complete all required fields.';
				return;
			}
		}
		error = '';
		onSubmit(result);
	}
</script>

<div class="card">
	<h2>{title}</h2>
	<p class="sub">{intro}</p>

	{@render children?.()}

	{#each fields as field (field.k)}
		<Field {field} {values} />
	{/each}

	<p class="err" role="alert">{error}</p>
	<button class="pri" onclick={submit}>{button}</button>
</div>
