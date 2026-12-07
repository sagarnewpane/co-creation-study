<script>
	let { sketch } = $props();
</script>

<figure class:screen={sketch.layout === 'screen'}>
	<figcaption>{sketch.layout === 'screen' ? 'Screen sketch' : 'Concept board'}</figcaption>
	<h3>{sketch.title}</h3>
	{#if sketch.colorNote}<p class="color-note">
			<strong>Requested colors</strong> · {sketch.colorNote}
		</p>{/if}
	<div class="panels">
		{#each sketch.panels as panel, i (i)}
			<div class="panel">
				<strong>{panel.label}</strong>{#if panel.detail}<p>{panel.detail}</p>{/if}
			</div>
		{/each}
	</div>
</figure>

<style>
	figure {
		margin: 0.8rem 0;
		padding: 1rem;
		background: #eee7fb;
		color: #302348;
		border: 1px solid #b6a3cb;
		border-radius: 14px;
		white-space: normal;
	}
	figcaption {
		font-size: 0.8rem;
		font-weight: 650;
		color: #5b4773;
	}
	h3 {
		margin: 0.35rem 0 0.9rem;
		line-height: 1.25;
	}
	.panels {
		display: grid;
		grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
		gap: 0.65rem;
	}
	.panel {
		border-top: 4px solid #b5a2df;
		border-radius: 6px;
		background: #fffaf1;
		padding: 0.7rem;
		box-shadow: 0 2px 3px #37274c19;
	}
	.panel:nth-child(3n + 2) {
		border-color: #66b9ab;
	}
	.panel:nth-child(3n) {
		border-color: #edac69;
	}
	p {
		margin: 0.25rem 0 0;
		font-size: 0.92rem;
	}
	.color-note {
		margin: 0 0 0.75rem;
	}
	.screen {
		border: 2px solid #625380;
		background: #faf8ff;
		padding-top: 0;
		overflow: hidden;
	}
	.screen figcaption {
		margin: 0 -1rem 0.7rem;
		padding: 0.3rem 1rem;
		background: #ded5f1;
	}
	.screen .panels {
		grid-template-columns: 1fr;
	}
	.screen .panel {
		border: 1px solid #d5cbe3;
		border-left: 5px solid #8972ad;
		background: white;
	}
</style>
