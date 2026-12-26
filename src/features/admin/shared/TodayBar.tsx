// src/features/admin/shared/TodayBar.tsx
//
// "Today across the platform": one bar split by how today's bookings stand, with its legend.
import { DESK } from '../../../styles/deskTokens'
import SplitBar from './SplitBar'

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

export default function TodayBar({ counts, what }: { counts: TodayCounts | null; what: string }) {
	return (
		<SplitBar
			title="Today across the platform"
			caption={counts ? `${counts.total} ${what} today` : ''}
			parts={PARTS.map((part) => ({ ...part, value: counts?.[part.key] }))}
		/>
	)
}
