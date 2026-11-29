export const site = {
	title: 'Tommy Long',
	tagline: 'Musings of a (mostly) reformed angry developer.',
	description: '.NET, architecture, testing and working with AI, from a developer who has opinions about all of them.',
	author: 'Tommy Long',
	links: {
		github: 'https://github.com/smudge202',
		linkedin: 'https://www.linkedin.com/in/smudge202',
		stackoverflow: 'https://stackoverflow.com/users/707618/smudge202',
		email: 'mailto:blog@devbot.net',
	},
	giscus: {
		repo: 'smudge202/smudge202.github.io',
		repoId: 'MDEwOlJlcG9zaXRvcnkzNDU0MzY4MA==',
		category: 'Comments',
		categoryId: 'DIC_kwDOAg8YQM4DMO4X',
	},
	cloudflareAnalyticsToken: '',
} as const;

export const giscusConfigured = site.giscus.repoId !== '' && site.giscus.categoryId !== '';
