<script>
	import '../app.css';
	import favicon from '#lib/assets/favicon.svg';

	let { children } = $props();
</script>

<svelte:head>
	<title>Co-Creation Study</title>
	<meta name="description" content="A study on how AI suggestions shape project goals." />
	<link rel="icon" href={favicon} />
</svelte:head>

{@render children()}
