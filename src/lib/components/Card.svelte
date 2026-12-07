<script>
	import Field from './Field.svelte';

	let { title, intro = '', fields = [], button = 'Continue', onSubmit, children } = $props();

	let values = $state({});

	let error = $state('');
	let card;

	function submit() {
		const result = {};
		for (const f of fields) {
			result[f.k] = values[f.k] ?? '';
			if (String(result[f.k]).trim() === '' && !f.opt) {
				error = 'One more answer here: ' + f.l;
				card
					.querySelector(
						'[data-field="' +
							f.k +
							'"] input, [data-field="' +
							f.k +
							'"] textarea, [data-field="' +
							f.k +
							'"] select'
					)
					?.focus();
				return;
			}
		}
		error = '';
		onSubmit(result);
	}
</script>

<div class="card" bind:this={card}>
	<h2>{title}</h2>
	<p class="sub">{intro}</p>

	{@render children?.()}

	{#each fields as field (field.k)}
		{#if field.opt && field.t === 'area'}
			<details class="optional-answer" data-field={field.k}>
				<summary>{field.l} <small>(optional)</small></summary>
				<Field {field} {values} hideLabel />
			</details>
		{:else}
			<div data-field={field.k}><Field {field} {values} /></div>
		{/if}
	{/each}

	<p class="err" role="alert">{error}</p>
	<button class="pri" onclick={submit}>{button}</button>
</div>
