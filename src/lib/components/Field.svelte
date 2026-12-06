<script>
	let { field, values } = $props();

	const name = 'r' + Math.random().toString(36).slice(2);
	const options = $derived(field.t === 'likert' ? [1, 2, 3, 4, 5, 6, 7] : (field.o ?? []));

	function set(value) {
		values[field.k] = field.t === 'likert' ? Number(value) : value;
	}
</script>

{#if field.t === 'seg' || field.t === 'likert'}
	<div class="f">
		<label class="q">{field.l}</label>
		<div class="seg" class:lk={field.t === 'likert'}>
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
{:else if field.t === 'sel'}
	<div class="f">
		<label class="q" for={field.k}>{field.l}</label>
		<select
			id={field.k}
			value={values[field.k] ?? ''}
			onchange={(e) => (values[field.k] = e.currentTarget.value)}
		>
			<option value="">Select…</option>
			{#each field.o as option (option)}
				<option value={option}>{option}</option>
			{/each}
		</select>
	</div>
{:else}
	<div class="f">
		<label class="q" for={field.k}>{field.l}</label>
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
