// src/features/admin/shared/people/CountTiles.tsx
//
// All / Upcoming / Completed / Cancelled / No-shows above a professional's appointments: a count each, the chosen one outlined.
import { Box } from '@mui/material'
import { DESK } from '../../../../styles/deskTokens'
import { CARD } from '../../verification/consoleStyles'
import type { CountTab } from './peopleTypes'
import { RAISED } from './RecordParts'

const TILES: { value: CountTab; label: string; color: string }[] = [
	{ value: 'all', label: 'All', color: DESK.ink },
	{ value: 'upcoming', label: 'Upcoming', color: DESK.primary },
	{ value: 'completed', label: 'Completed', color: DESK.success },
	{ value: 'cancelled', label: 'Cancelled', color: DESK.danger },
	{ value: 'no_show', label: 'No-shows', color: DESK.warning },
]

export default function CountTiles({
	counts,
	value,
	onChange,
}: {
	counts: Record<CountTab, number> | null
	value: CountTab
	onChange: (value: CountTab) => void
}) {
	return (
		<Box sx={{ display: 'grid', gap: '12px', gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))' }}>
			{TILES.map((tile) => {
				const on = tile.value === value
				return (
					<Box
						key={tile.value}
						component="button"
						type="button"
						aria-pressed={on}
						onClick={() => onChange(tile.value)}
						sx={{
							...CARD,
							borderRadius: '14px',
							borderColor: on ? DESK.primary : DESK.line,
							boxShadow: RAISED,
							p: '12px 14px',
							textAlign: 'left',
							fontFamily: 'inherit',
							color: DESK.ink,
							cursor: 'pointer',
						}}
					>
						<Box sx={{ fontSize: 12, fontWeight: 600, color: DESK.muted }}>{tile.label}</Box>
						<Box sx={{ fontSize: 22, fontWeight: 800, color: tile.color }}>
							{counts?.[tile.value] ?? '—'}
						</Box>
					</Box>
				)
			})}
		</Box>
	)
}
