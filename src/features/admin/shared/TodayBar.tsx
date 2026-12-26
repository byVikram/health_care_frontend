// src/features/admin/shared/TodayBar.tsx
//
// "Today across the platform": one bar split by how today's bookings stand, with its legend.
import { Box } from '@mui/material'
import { DESK } from '../../../styles/deskTokens'
import { CARD } from '../verification/consoleStyles'
import { RAISED } from './people/RecordParts'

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
		<Box sx={{ ...CARD, boxShadow: RAISED, p: '16px 18px', display: 'flex', flexDirection: 'column', gap: '12px' }}>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '8px' }}>
				<Box component="h2" sx={{ m: 0, fontSize: 16, fontWeight: 800 }}>
					Today across the platform
				</Box>
				<Box sx={{ fontSize: 13, color: DESK.muted }}>{counts ? `${counts.total} ${what} today` : ''}</Box>
			</Box>
			<Box
				aria-hidden="true"
				sx={{
					display: 'flex',
					gap: '2px',
					height: 14,
					borderRadius: '999px',
					overflow: 'hidden',
					bgcolor: DESK.chip,
				}}
			>
				{PARTS.map((part) =>
					counts?.[part.key] ? (
						<Box key={part.key} sx={{ flexGrow: counts[part.key], bgcolor: part.color }} />
					) : null
				)}
			</Box>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '18px', fontSize: 13 }}>
				{PARTS.map((part) => (
					<Box key={part.key} sx={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
						<Box sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: part.color }} />
						<b>{counts?.[part.key] ?? '—'}</b>
						<Box component="span" sx={{ color: DESK.muted }}>
							{part.label}
						</Box>
					</Box>
				))}
			</Box>
		</Box>
	)
}
