// src/features/admin/shared/todayParts.ts
//
// How a day's bookings split on a bar: the colours and words of each state, for TodayBar and the dashboard.
import { DESK } from '../../../styles/deskTokens'
import type { SplitPart } from './SplitBar'

export interface TodayCounts {
	total: number
	completed: number
	in_progress: number
	upcoming: number
	cancelled: number
}

const PARTS: { key: Exclude<keyof TodayCounts, 'total'>; label: string; color: string }[] = [
	{ key: 'completed', label: 'completed', color: DESK.success },
	{ key: 'in_progress', label: 'in progress', color: DESK.primary },
	{ key: 'upcoming', label: 'upcoming', color: DESK.mint },
	{ key: 'cancelled', label: 'cancelled or no-show', color: DESK.danger },
]

/** Without counts (still loading) the legend shows dashes. */
export const todayParts = (counts: TodayCounts | null): SplitPart[] =>
	PARTS.map((part) => ({ ...part, value: counts?.[part.key] }))
