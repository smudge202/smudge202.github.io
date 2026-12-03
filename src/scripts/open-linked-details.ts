const openLinked = () => {
	const id = decodeURIComponent(location.hash.slice(1));
	const target = id && document.getElementById(id);
	if (!target) return;
	for (let details = target.closest('details'); details; details = details.parentElement?.closest('details') ?? null) {
		details.open = true;
	}
	target.scrollIntoView();
};

openLinked();
window.addEventListener('hashchange', openLinked);
