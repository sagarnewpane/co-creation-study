<script>
	let { progress = 0, pid = '' } = $props();
	const stages = [
		'Welcome',
		'About you',
		'Project idea',
		'Chat guide',
		'Project chat',
		'Final idea',
		'Reflection',
		'Review',
		'Debrief'
	];
</script>

<header>
	<div class="logo">✦</div>
	<b>Co-Creation Study</b>
	<small class="stage">{stages[progress]}</small>
	<div
		class="trk"
		role="progressbar"
		aria-label="Study progress"
		aria-valuemin="0"
		aria-valuemax="8"
		aria-valuenow={progress}
	>
		<div id="bar" style:width={`${(progress / 8) * 100}%`}></div>
	</div>
	<small id="pidl">ID {pid}</small>
</header>
