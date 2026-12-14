export const areas = {
	'clean-space': {
		title: 'Clean Space',
		home: '/clean-space/',
		feed: '/clean-space/feed.xml',
		description: 'Notes from building Clean Space, a space game where nothing tells you the truth.',
	},
} as const;

export type AreaId = keyof typeof areas;

export const isArea = (section: string): section is AreaId => section in areas;
