// src/features/admin/dashboard/insights/ValueSection.tsx
//
// "Bookings and value": six figures for the period, and the booked value of each week by line.
import { Box, Tooltip } from '@mui/material'
import StatTile from '../../../../components/common/StatTile/StatTile'
import { DESK } from '../../../../styles/deskTokens'
import Panel from '../Panel'
import { LINES, localDay, rupees } from '../dashboardFormat'
import type { BookingLine, Insights, InsightsWeek } from '../types'
import { count, labelled, weekLabel } from './format'

const KEYS = Object.keys(LINES) as BookingLine[]
const HEIGHT = 200

const TILES: { key: BookingLine; label: string }[] = [
	{ key: 'consults', label: 'Doctor consults' },
	{ key: 'visits', label: 'Ancillary visits' },
	{ key: 'lab', label: 'Lab orders' },
	{ key: 'pharmacy', label: 'Pharmacy orders' },
]

const totalOf = (week: InsightsWeek) => KEYS.reduce((sum, key) => sum + week[key], 0)

/** The days a week's figures cover, "6 Oct – 12 Oct": the first and last weeks stop where the chosen range does. */
const daysOf = (week: string, { from, to }: Insights['range']) => {
	const sunday = localDay(week)
	sunday.setDate(sunday.getDate() + 6)
	const first = week < from ? from : week
	const last = sunday > localDay(to) ? to : null
	const start = weekLabel(first)
	const end = last ? weekLabel(last) : sunday.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
	return start === end ? start : `${start} – ${end}`
}

const TIP = {
	p: '12px 14px',
	minWidth: 210,
	maxWidth: 'none',
	borderRadius: '12px',
	bgcolor: DESK.raised,
	color: DESK.ink,
	border: `1px solid ${DESK.line}`,
	boxShadow: DESK.shadowMenu,
	fontFamily: 'inherit',
	fontSize: 13,
	fontWeight: 500,
} as const

/** What a week's bar is made of. */
function WeekDetail({ week, days }: { week: InsightsWeek; days: string }) {
	const row = { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '24px' } as const
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
			<Box sx={{ fontSize: 12, fontWeight: 700, color: DESK.muted }}>{days}</Box>
			{KEYS.map((key) => (
				<Box key={key} sx={row}>
					<Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
						<Box sx={{ width: 9, height: 9, borderRadius: '2px', bgcolor: LINES[key].color }} />
						{LINES[key].label}
					</Box>
					<b>{rupees(week[key])}</b>
				</Box>
			))}
			<Box sx={{ ...row, pt: '6px', borderTop: `1px solid ${DESK.lineSoft}`, fontWeight: 800 }}>
				<span>Total</span>
				<span>{rupees(totalOf(week))}</span>
			</Box>
		</Box>
	)
}

export default function ValueSection({ data }: { data: Insights }) {
	const { totals, weeks, value_by_line: byLine } = data
	const most = Math.max(1, ...weeks.map(totalOf))

	return (
		<>
			<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: '12px' }}>
				{TILES.map((tile) => (
					<StatTile key={tile.key} label={tile.label} value={count(totals[tile.key])} />
				))}
				<StatTile label="Booked value" value={rupees(totals.booked_value)} />
				<StatTile
					label="Cancellation rate"
					value={totals.cancellation_rate === null ? '—' : `${totals.cancellation_rate}%`}
				/>
			</Box>

			<Panel title="Booked value by week" caption={`${rupees(totals.booked_value)} in total`}>
				<Box sx={{ overflowX: 'auto' }}>
					<Box
						sx={{
							display: 'grid',
							gridTemplateColumns: `repeat(${weeks.length}, minmax(14px, 1fr))`,
							gap: '6px',
							alignItems: 'stretch',
						}}
					>
						{weeks.map((week, index) => {
							const total = totalOf(week)
							const days = daysOf(week.week, data.range)
							const show = labelled(index, weeks.length)
							const parts = KEYS.map((key) => `${LINES[key].label} ${rupees(week[key])}`).join(', ')
							return (
								<Tooltip
									key={week.week}
									title={<WeekDetail week={week} days={days} />}
									placement="top"
									disableInteractive
									slotProps={{ tooltip: { sx: TIP } }}
								>
									<Box
										role="img"
										tabIndex={0}
										aria-label={`${days}: ${rupees(total)} in total. ${parts}`}
										sx={{
											height: '100%',
											display: 'flex',
											flexDirection: 'column',
											justifyContent: 'flex-end',
											alignItems: 'center',
											gap: '4px',
											minWidth: 0,
											borderRadius: '8px',
											'&:hover, &:focus-visible': { bgcolor: DESK.primaryTint },
										}}
									>
										<Box
											sx={{
												fontSize: 11,
												color: DESK.muted,
												whiteSpace: 'nowrap',
												minHeight: 16,
											}}
										>
											{show && total ? rupees(total) : ''}
										</Box>
										<Box
											sx={{
												width: '100%',
												maxWidth: 44,
												display: 'flex',
												flexDirection: 'column-reverse',
											}}
										>
											{KEYS.map((key) => (
												<Box
													key={key}
													sx={{
														height: (week[key] / most) * HEIGHT,
														bgcolor: LINES[key].color,
													}}
												/>
											))}
											{!total && <Box sx={{ height: 2, bgcolor: DESK.line }} />}
										</Box>
										<Box
											sx={{
												fontSize: 11,
												color: DESK.muted,
												whiteSpace: 'nowrap',
												minHeight: 16,
											}}
										>
											{show ? weekLabel(week.week) : ''}
										</Box>
									</Box>
								</Tooltip>
							)
						})}
					</Box>
				</Box>
				<Box
					sx={{
						display: 'flex',
						flexWrap: 'wrap',
						gap: '18px',
						borderTop: `1px solid ${DESK.lineSoft}`,
						pt: '10px',
					}}
				>
					{KEYS.map((key) => (
						<Box key={key} sx={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 13 }}>
							<Box sx={{ width: 9, height: 9, borderRadius: '2px', bgcolor: LINES[key].color }} />
							{LINES[key].label} <b>{rupees(byLine[key])}</b>
						</Box>
					))}
				</Box>
			</Panel>
		</>
	)
}
