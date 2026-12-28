// src/features/admin/dashboard/insights/format.ts
import { localDay } from '../dashboardFormat'

export const count = (value: number) => value.toLocaleString('en-IN')

export const percent = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0)

/** "6 Oct" */
export const weekLabel = (iso: string) => localDay(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

/** With many bars only every second or third one is labelled, always counting from the newest. */
export const labelled = (index: number, bars: number) => {
	const every = bars > 16 ? 4 : bars > 8 ? 2 : 1
	return (bars - 1 - index) % every === 0
}
