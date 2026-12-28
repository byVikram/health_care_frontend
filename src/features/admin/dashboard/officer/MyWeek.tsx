// src/features/admin/dashboard/officer/MyWeek.tsx
//
// "My week": the officer's decisions by day, three bars a day.
import { Box } from '@mui/material'
import { DESK } from '../../../../styles/deskTokens'
import Panel from '../Panel'
import { localDay, plural } from '../dashboardFormat'
import type { OfficerDashboard, Outcome } from '../types'
import { OUTCOMES } from './outcomes'

const KINDS = Object.keys(OUTCOMES) as Outcome[]
const HEIGHT = 110

const dayName = (iso: string) => localDay(iso).toLocaleDateString('en-GB', { weekday: 'short' })
const dayDate = (iso: string) => localDay(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })

export default function MyWeek({ week }: { week: OfficerDashboard['week'] }) {
	const most = Math.max(1, ...week.flatMap((day) => KINDS.map((kind) => day[kind])))
	const totals = KINDS.map((kind) => ({ kind, total: week.reduce((sum, day) => sum + day[kind], 0) }))
	const decided = totals.reduce((sum, item) => sum + item.total, 0)
	const first = week[0]
	const last = week[week.length - 1]

	return (
		<Panel
			title="My week"
			caption={first && `${dayDate(first.date)} – ${dayDate(last.date)} · ${plural(decided, 'decision')}`}
		>
			<Box sx={{ display: 'grid', gridTemplateColumns: `repeat(${week.length}, minmax(0, 1fr))`, gap: '8px' }}>
				{week.map((day) => (
					<Box
						key={day.date}
						role="img"
						aria-label={`${dayName(day.date)}: ${day.approved} approved, ${day.sent_back} sent back, ${day.rejected} rejected`}
						sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px' }}
					>
						<Box sx={{ height: HEIGHT, display: 'flex', alignItems: 'flex-end', gap: '4px' }}>
							{KINDS.map((kind) => (
								<Box
									key={kind}
									title={`${day[kind]} ${OUTCOMES[kind].label.toLowerCase()}`}
									sx={{
										width: 14,
										height: Math.max(2, (day[kind] / most) * HEIGHT),
										borderRadius: '4px 4px 0 0',
										bgcolor: OUTCOMES[kind].bar,
									}}
								/>
							))}
						</Box>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>{dayName(day.date)}</Box>
					</Box>
				))}
			</Box>
			<Box
				sx={{
					display: 'flex',
					flexWrap: 'wrap',
					gap: '16px',
					borderTop: `1px solid ${DESK.lineSoft}`,
					pt: '10px',
				}}
			>
				{totals.map(({ kind, total }) => (
					<Box key={kind} sx={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 13 }}>
						<Box sx={{ width: 9, height: 9, borderRadius: '2px', bgcolor: OUTCOMES[kind].bar }} />
						{OUTCOMES[kind].label} <b>{total}</b>
					</Box>
				))}
			</Box>
		</Panel>
	)
}
