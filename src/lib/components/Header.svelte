<script>
	let { progress = 0, pid = '' } = $props();
</script>

<header>
	<div class="logo">✦</div>
	<b>Co-Creation Study</b>
	<div class="trk"><div id="bar" style:width={`${(progress / 8) * 100}%`}></div></div>
	<small id="pidl">ID {pid}</small>
</header>
