// src/features/admin/shared/TodayBar.tsx
//
// "Today across the platform": one bar split by how today's bookings stand, with its legend.
import SplitBar from './SplitBar'
import { todayParts, type TodayCounts } from './todayParts'

export default function TodayBar({ counts, what }: { counts: TodayCounts | null; what: string }) {
	return (
		<SplitBar
			title="Today across the platform"
			caption={counts ? `${counts.total} ${what} today` : ''}
			parts={todayParts(counts)}
		/>
	)
}
