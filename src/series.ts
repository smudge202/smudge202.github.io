export const series = {
	'ai-new-starter': { title: 'Managing the AI new starter' },
} as const;

export type SeriesId = keyof typeof series;

export const seriesIds = Object.keys(series) as [SeriesId, ...SeriesId[]];
