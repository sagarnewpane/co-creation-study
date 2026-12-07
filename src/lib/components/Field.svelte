<script>
	let { field, values, hideLabel = false } = $props();

	let customGoal = '';
	const name = 'r' + Math.random().toString(36).slice(2);
	const options = $derived(field.t === 'likert' ? [1, 2, 3, 4, 5, 6, 7] : (field.o ?? []));

	function set(value) {
		values[field.k] = field.t === 'likert' ? Number(value) : value;
	}
</script>

{#if field.t === 'seg' || field.t === 'likert'}
	<div class="f">
		<div class="q" id={name}>{field.l}</div>
		<div role="radiogroup" aria-labelledby={name} class="seg" class:lk={field.t === 'likert'}>
			{#each options as value (value)}
				<label class="pill">
					<input
						type="radio"
						{name}
						{value}
						checked={values[field.k] === value}
						onchange={() => set(value)}
					/>
					<span>{value}</span>
				</label>
			{/each}
		</div>
		{#if field.t === 'likert'}
			<div class="ends">
				<span>{field.lo || 'Not at all'}</span>
				<span>{field.hi || 'Very much'}</span>
			</div>
		{/if}
	</div>
{:else if field.t === 'sel' || field.t === 'starter'}
	<div class="f">
		<label hidden={hideLabel} class="q" for={field.k}>{field.l}</label>
		<select
			id={field.k}
			value={values[field.k] ?? ''}
			onchange={(e) => {
				const next = e.currentTarget.value;
				if (field.t === 'starter') {
					if (!values.starter) customGoal = values.goal || '';
					values.goal = next || customGoal;
				}
				values[field.k] = next;
			}}
		>
			<option value="">{field.t === 'starter' ? 'Write my own idea' : 'Select…'}</option>
			{#each field.o as option (option)}
				<option value={option}>{option}</option>
			{/each}
		</select>
	</div>
{:else}
	<div class="f">
		<label hidden={hideLabel} class="q" for={field.k}>{field.l}</label>
		{#if field.t === 'area'}
			<textarea
				id={field.k}
				rows={field.r || 3}
				value={values[field.k] ?? ''}
				oninput={(e) => (values[field.k] = e.currentTarget.value)}></textarea>
		{:else}
			<input
				id={field.k}
				type="text"
				value={values[field.k] ?? ''}
				oninput={(e) => (values[field.k] = e.currentTarget.value)}
			/>
		{/if}
	</div>
{/if}
