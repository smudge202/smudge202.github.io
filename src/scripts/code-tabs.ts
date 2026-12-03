const storageKey = 'code-tab';

const groups = [...document.querySelectorAll<HTMLElement>('.code-tabs')];
const tabsOf = (group: HTMLElement) => [...group.querySelectorAll<HTMLButtonElement>('[role="tab"]')];

const show = (group: HTMLElement, name: string) => {
	for (const tab of tabsOf(group)) {
		const selected = tab.dataset.tab === name;
		tab.setAttribute('aria-selected', String(selected));
		tab.tabIndex = selected ? 0 : -1;
		document.getElementById(tab.getAttribute('aria-controls')!)!.hidden = !selected;
	}
};

const choose = (tab: HTMLButtonElement) => {
	const name = tab.dataset.tab!;
	const top = tab.getBoundingClientRect().top;
	for (const group of groups) {
		if (tabsOf(group).some((other) => other.dataset.tab === name)) show(group, name);
	}
	window.scrollBy(0, tab.getBoundingClientRect().top - top);
	try {
		localStorage.setItem(storageKey, name);
	} catch {}
};

let saved: string | null = null;
try {
	saved = localStorage.getItem(storageKey);
} catch {}

for (const group of groups) {
	const list = group.querySelector<HTMLElement>('[role="tablist"]')!;
	const tabs = tabsOf(group);
	const names = tabs.map((tab) => tab.dataset.tab!);
	show(group, saved && names.includes(saved) ? saved : names[0]);
	list.hidden = false;
	group.classList.add('is-tabbed');
	list.addEventListener('click', (event) => {
		const tab = (event.target as HTMLElement).closest<HTMLButtonElement>('[role="tab"]');
		if (tab) choose(tab);
	});
	list.addEventListener('keydown', (event) => {
		const step = ({ ArrowRight: 1, ArrowLeft: -1 } as Record<string, number>)[event.key];
		if (!step) return;
		const next = tabs[(tabs.indexOf(event.target as HTMLButtonElement) + step + tabs.length) % tabs.length];
		next.focus();
		choose(next);
	});
}
