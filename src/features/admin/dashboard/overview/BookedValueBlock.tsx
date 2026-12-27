// src/features/admin/dashboard/overview/BookedValueBlock.tsx
//
// "Today's booked value": what patients booked so far today and have not cancelled, against the same weekday last week.
// Not money received: no payment is taken in the app yet.
import { Box } from '@mui/material'
import { DESK } from '../../../../styles/deskTokens'
import { CARD } from '../../verification/consoleStyles'
import { LINES, change, localDay, rupees } from '../dashboardFormat'
import Panel from '../Panel'
import type { BookedValue } from '../types'

const TILE = {
	...CARD,
	borderRadius: '12px',
	p: '10px 12px',
	display: 'flex',
	flexDirection: 'column',
	gap: '2px',
} as const

export default function BookedValueBlock({ value }: { value: BookedValue }) {
	const against = `last ${localDay(value.compared_with).toLocaleDateString('en-GB', { weekday: 'long' })}`
	const total = change(value.total, value.previous_total, against)
	return (
		<Panel
			title="Today’s booked value"
			caption={`What patients booked · compared with ${against} at the same time`}
		>
			<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(170px, 1fr))', gap: '10px' }}>
				<Box sx={{ ...TILE, border: 0, bgcolor: DESK.primaryTint }}>
					<Box sx={{ fontSize: 13, color: DESK.muted }}>Total so far</Box>
					<Box sx={{ fontSize: 24, lineHeight: '30px', fontWeight: 800 }}>{rupees(value.total)}</Box>
					<Box sx={{ fontSize: 12, fontWeight: 800, color: total.color }}>{total.text}</Box>
				</Box>
				{value.lines.map((line) => {
					const moved = change(line.value, line.previous, against)
					return (
						<Box key={line.key} sx={TILE}>
							<Box
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: '6px',
									fontSize: 13,
									color: DESK.muted,
								}}
							>
								<Box
									sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: LINES[line.key].color }}
								/>
								{LINES[line.key].label}
							</Box>
							<Box sx={{ fontSize: 17, fontWeight: 800 }}>{rupees(line.value)}</Box>
							<Box sx={{ fontSize: 12, fontWeight: 800, color: moved.color }}>{moved.text}</Box>
						</Box>
					)
				})}
			</Box>
		</Panel>
	)
}
