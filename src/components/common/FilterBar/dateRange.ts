// src/components/common/FilterBar/dateRange.ts
//
// The quick ranges of the date filter. Dates are YYYY-MM-DD strings, by this browser's calendar.

export type DatePreset =
	| 'all'
	| 'today'
	| 'tomorrow'
	| 'next7'
	| 'yesterday'
	| '7d'
	| '30d'
	| 'month'
	| 'lastMonth'
	| '4w'
	| '8w'
	| '12w'
	| 'custom'

export const DATE_PRESETS: { value: DatePreset; label: string }[] = [
	{ value: 'all', label: 'Any time' },
	{ value: 'today', label: 'Today' },
	{ value: 'tomorrow', label: 'Tomorrow' },
	{ value: 'next7', label: 'Next 7 days' },
	{ value: 'yesterday', label: 'Yesterday' },
	{ value: '7d', label: 'Last 7 days' },
	{ value: '30d', label: 'Last 30 days' },
	{ value: 'month', label: 'This month' },
	{ value: 'lastMonth', label: 'Last month' },
	{ value: '4w', label: 'Last 4 weeks' },
	{ value: '8w', label: 'Last 8 weeks' },
	{ value: '12w', label: 'Last 12 weeks' },
	{ value: 'custom', label: 'Custom range' },
]

export interface DateRange {
	preset: DatePreset
	/** Empty for "Any time". */
	from: string
	to: string
}

const pad = (n: number) => String(n).padStart(2, '0')
export const isoDay = (date: Date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
export const dayOf = (iso: string) => new Date(`${iso}T00:00:00`)

const shifted = (days: number) => {
	const date = new Date()
	date.setDate(date.getDate() + days)
	return isoDay(date)
}

/** The Monday `weeks - 1` weeks before this week's: that many weeks, counting this one. */
const weeksBack = (weeks: number) => shifted(-((new Date().getDay() + 6) % 7) - 7 * (weeks - 1))

/** Whole weeks, for figures shown by week: offered only where asked for. */
export const WEEK_PRESETS: DatePreset[] = ['4w', '8w', '12w']

/** The days a choice covers; `from` / `to` are only read for a custom range. */
export const rangeOf = (preset: DatePreset, from = '', to = ''): DateRange => {
	const now = new Date()
	const days: Record<DatePreset, [string, string]> = {
		all: ['', ''],
		today: [shifted(0), shifted(0)],
		tomorrow: [shifted(1), shifted(1)],
		next7: [shifted(0), shifted(6)],
		yesterday: [shifted(-1), shifted(-1)],
		'7d': [shifted(-6), shifted(0)],
		'30d': [shifted(-29), shifted(0)],
		month: [isoDay(new Date(now.getFullYear(), now.getMonth(), 1)), shifted(0)],
		lastMonth: [
			isoDay(new Date(now.getFullYear(), now.getMonth() - 1, 1)),
			isoDay(new Date(now.getFullYear(), now.getMonth(), 0)),
		],
		'4w': [weeksBack(4), shifted(0)],
		'8w': [weeksBack(8), shifted(0)],
		'12w': [weeksBack(12), shifted(0)],
		custom: [from, to || from],
	}
	const [start, end] = days[preset] ?? days.all
	return { preset, from: start, to: end }
}

/** The choices that look ahead, offered only where a list has future dates. */
export const FORWARD_PRESETS: DatePreset[] = ['tomorrow', 'next7']

/** The range the address bar holds; `fallback` is the list's own starting choice. */
export const rangeFrom = (filters: Record<string, string>, fallback: DatePreset) =>
	rangeOf((filters.period as DatePreset | undefined) ?? fallback, filters.from, filters.to)

/** What to put in the address bar for a range (nothing for the list's starting choice). */
export const rangeParams = (range: DateRange, fallback: DatePreset): Record<string, string> => ({
	period: range.preset === fallback ? '' : range.preset,
	from: range.preset === 'custom' ? range.from : '',
	to: range.preset === 'custom' ? range.to : '',
})

export const shortDay = (iso: string) =>
	iso ? dayOf(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : ''

/** "Today", "Last 7 days", or "14 Nov – 20 Nov 2026" for a range picked on the calendar. */
export const rangeText = (range: DateRange) => {
	if (range.preset !== 'custom') return DATE_PRESETS.find((p) => p.value === range.preset)?.label ?? 'Any time'
	const year = range.to ? dayOf(range.to).getFullYear() : ''
	if (range.from === range.to) return `${shortDay(range.from)} ${year}`
	return `${shortDay(range.from)} – ${shortDay(range.to)} ${year}`
}
