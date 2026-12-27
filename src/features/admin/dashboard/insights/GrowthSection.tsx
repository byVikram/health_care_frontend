// src/features/admin/dashboard/insights/GrowthSection.tsx
//
// "Sign-ups": new patients, professionals approved, where the applications are, and the weeks in a table.
import { Box } from '@mui/material'
import { Link } from 'react-router-dom'
import StatTile from '../../../../components/common/StatTile/StatTile'
import { ROUTES } from '../../../../constants/routes'
import { DESK } from '../../../../styles/deskTokens'
import { exportCsv, type CsvColumn } from '../../shared/exportCsv'
import { BUTTON } from '../../verification/consoleStyles'
import Panel from '../Panel'
import type { Funnel, Insights, InsightsWeek, ShareCount } from '../types'
import { count, labelled, percent, weekLabel } from './format'
import ShareRows from './ShareRows'

const NOTE = { fontSize: 12, color: DESK.muted } as const
const PAIR = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' } as const

const TILES: { key: keyof Insights['signups']; label: string }[] = [
	{ key: 'patients', label: 'New patients' },
	{ key: 'doctors', label: 'New doctors approved' },
	{ key: 'providers', label: 'New ancillary providers approved' },
	{ key: 'applications', label: 'Provider applications' },
]

const CHARTS: { key: 'patients' | 'doctors' | 'providers'; title: string; color: string }[] = [
	{ key: 'patients', title: 'Patients', color: DESK.primary },
	{ key: 'doctors', title: 'Doctors', color: DESK.lilac },
	{ key: 'providers', title: 'Ancillary providers', color: DESK.amber },
]

const STEPS: { key: keyof Funnel; label: string; bg: string }[] = [
	{ key: 'applied', label: 'Applied', bg: DESK.primaryTint },
	{ key: 'in_review', label: 'In review', bg: DESK.primaryTint },
	{ key: 'approved', label: 'Approved', bg: DESK.successSoft },
	{ key: 'rejected', label: 'Rejected', bg: DESK.dangerSoft },
]

/** How the newest week compares with the one before it. */
const latest = (values: number[]) => {
	const [before, last] = values.slice(-2)
	if (values.length < 2) return null
	const change = last - before
	if (!change) return { text: `Latest week: ${count(last)} (same as week before)`, color: DESK.muted }
	return {
		text: `Latest week: ${count(last)} (${change > 0 ? '+' : '−'}${count(Math.abs(change))} vs week before)`,
		color: change > 0 ? DESK.success : DESK.danger,
	}
}

function WeekChart({
	title,
	color,
	weeks,
	values,
}: {
	title: string
	color: string
	weeks: string[]
	values: number[]
}) {
	const most = Math.max(1, ...values)
	const note = latest(values)
	return (
		<Panel title={title} caption={`${count(values.reduce((a, b) => a + b, 0))} in total`}>
			<Box
				role="img"
				aria-label={`${title} by week: ${values.join(', ')}`}
				sx={{ display: 'flex', alignItems: 'flex-end', gap: '4px', height: 110 }}
			>
				{values.map((value, index) => (
					<Box
						key={weeks[index]}
						title={`Week of ${weekLabel(weeks[index])}: ${count(value)}`}
						sx={{
							flex: 1,
							height: Math.max(2, (value / most) * 110),
							bgcolor: color,
							opacity: index === values.length - 1 ? 1 : 0.6,
							borderRadius: '3px 3px 0 0',
						}}
					/>
				))}
			</Box>
			<Box sx={{ display: 'flex', gap: '4px' }}>
				{weeks.map((week, index) => (
					<Box
						key={week}
						sx={{ flex: 1, minWidth: 0, fontSize: 10, color: DESK.faint, whiteSpace: 'nowrap' }}
					>
						{labelled(index, weeks.length) && weeks.length <= 8 ? weekLabel(week) : ''}
					</Box>
				))}
			</Box>
			{weeks.length > 8 && (
				<Box sx={{ ...NOTE, display: 'flex', justifyContent: 'space-between' }}>
					<span>{weekLabel(weeks[0])}</span>
					<span>{weekLabel(weeks[weeks.length - 1])}</span>
				</Box>
			)}
			{note && <Box sx={{ fontSize: 12, fontWeight: 700, color: note.color }}>{note.text}</Box>}
		</Panel>
	)
}

function Applications({ data }: { data: Insights['applications'] }) {
	return (
		<Panel
			title="Provider applications"
			caption={
				<Box
					component={Link}
					to={ROUTES.ADMIN.VERIFICATIONS}
					sx={{ color: DESK.primary, fontWeight: 800, textDecoration: 'none' }}
				>
					Verification queue
				</Box>
			}
		>
			<Box sx={NOTE}>Applications received in this period, where they are now</Box>
			{(
				[
					['doctor', 'Doctors'],
					['ancillary', 'Ancillary providers'],
				] as const
			).map(([kind, title]) => (
				<Box key={kind}>
					<Box sx={{ fontSize: 14, fontWeight: 800, mb: '6px' }}>{title}</Box>
					<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: '8px' }}>
						{STEPS.map((step) => (
							<Box key={step.key} sx={{ bgcolor: step.bg, borderRadius: '10px', p: '8px 10px' }}>
								<Box sx={{ fontSize: 20, fontWeight: 800 }}>{count(data[kind][step.key])}</Box>
								<Box sx={NOTE}>{step.label}</Box>
							</Box>
						))}
					</Box>
				</Box>
			))}
		</Panel>
	)
}

function Active({ data }: { data: Insights['active'] }) {
	const rows = [
		{ title: 'Doctors', color: DESK.lilac, idle: 'approved doctors had no bookings', ...data.doctors },
		{
			title: 'Ancillary providers',
			color: DESK.amber,
			idle: 'approved providers had no visits',
			...data.providers,
		},
	]
	return (
		<Panel title="Active providers" caption="Approved, with at least one booking in this period">
			{rows.map((row) => (
				<Box key={row.title}>
					<ShareRows
						color={row.color}
						rows={[
							{
								label: row.title,
								value: `${count(row.active)} of ${count(row.approved)} approved · ${percent(row.active, row.approved)}%`,
								share: percent(row.active, row.approved),
							},
						]}
					/>
					<Box sx={{ ...NOTE, mt: '4px' }}>
						{count(row.approved - row.active)} {row.idle}
					</Box>
				</Box>
			))}
		</Panel>
	)
}

function Breakdown({ title, by, color, rows }: { title: string; by: string; color: string; rows: ShareCount[] }) {
	const total = rows.reduce((sum, row) => sum + row.count, 0)
	return (
		<Panel title={title} caption={by}>
			{rows.length === 0 && <Box sx={NOTE}>None approved in this period.</Box>}
			<ShareRows
				color={color}
				rows={rows.map((row) => ({
					label: row.label,
					value: count(row.count),
					share: percent(row.count, total),
				}))}
			/>
		</Panel>
	)
}

function WeekTable({ weeks }: { weeks: InsightsWeek[] }) {
	// newest first, each with the change from the week before it
	const rows = weeks
		.map((week, index) => {
			const before = index ? weeks[index - 1].patients : 0
			const change = before ? Math.round(((week.patients - before) / before) * 100) : null
			return { ...week, change }
		})
		.reverse()
	const columns: CsvColumn<(typeof rows)[number]>[] = [
		{ header: 'Week starting', value: (row) => row.week },
		{ header: 'Patients', value: (row) => row.patients },
		{ header: 'Doctors approved', value: (row) => row.doctors },
		{ header: 'Ancillary approved', value: (row) => row.providers },
		{ header: 'Applications', value: (row) => row.applications },
		{ header: 'Patients vs week before (%)', value: (row) => row.change },
	]
	const signed = (value: number | null) => (value === null ? '—' : `${value >= 0 ? '+' : '−'}${Math.abs(value)}%`)

	return (
		<Panel
			title="Week by week"
			caption={
				<Box
					component="button"
					type="button"
					onClick={() => exportCsv('sign-ups-by-week', columns, rows)}
					sx={{ ...BUTTON, height: 32, px: '12px', fontSize: 13, fontWeight: 800 }}
				>
					Export
				</Box>
			}
		>
			<Box sx={{ overflowX: 'auto' }}>
				<Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
					<thead>
						<tr>
							{[
								'Week starting',
								'Patients',
								'Doctors approved',
								'Ancillary approved',
								'Applications',
								'Patients vs week before',
							].map((header, index) => (
								<Box
									component="th"
									key={header}
									sx={{
										textAlign: index ? 'right' : 'left',
										p: '6px 8px',
										color: DESK.muted,
										fontWeight: 700,
									}}
								>
									{header}
								</Box>
							))}
						</tr>
					</thead>
					<tbody>
						{rows.map((row) => (
							<Box component="tr" key={row.week} sx={{ borderTop: `1px solid ${DESK.lineSoft}` }}>
								<Box component="td" sx={{ p: '6px 8px', fontWeight: 800 }}>
									{weekLabel(row.week)}
								</Box>
								{[row.patients, row.doctors, row.providers, row.applications].map((value, index) => (
									<Box component="td" key={index} sx={{ p: '6px 8px', textAlign: 'right' }}>
										{count(value)}
									</Box>
								))}
								<Box
									component="td"
									sx={{
										p: '6px 8px',
										textAlign: 'right',
										color:
											row.change === null
												? DESK.muted
												: row.change >= 0
													? DESK.success
													: DESK.danger,
									}}
								>
									{signed(row.change)}
								</Box>
							</Box>
						))}
					</tbody>
				</Box>
			</Box>
		</Panel>
	)
}

export default function GrowthSection({ data }: { data: Insights }) {
	const weeks = data.weeks.map((week) => week.week)
	return (
		<>
			<Box>
				<Box component="h2" sx={{ m: 0, fontSize: 18, fontWeight: 800 }}>
					Sign-ups
				</Box>
				<Box sx={{ fontSize: 13, color: DESK.muted }}>
					New patients, and providers approved after verification
				</Box>
			</Box>
			<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '12px' }}>
				{TILES.map((tile) => (
					<StatTile key={tile.key} label={tile.label} value={count(data.signups[tile.key])} />
				))}
			</Box>
			<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: '16px' }}>
				{CHARTS.map((chart) => (
					<WeekChart
						key={chart.key}
						title={chart.title}
						color={chart.color}
						weeks={weeks}
						values={data.weeks.map((week) => week[chart.key])}
					/>
				))}
			</Box>
			<Box sx={NOTE}>
				Doctors and ancillary providers are counted the week they were approved. Week labels are the Monday each
				week starts.
			</Box>
			<Box sx={PAIR}>
				<Applications data={data.applications} />
				<Active data={data.active} />
			</Box>
			<Box sx={PAIR}>
				<Breakdown title="New doctors" by="By speciality" color={DESK.lilac} rows={data.new_by_speciality} />
				<Breakdown title="New ancillary providers" by="By role" color={DESK.amber} rows={data.new_by_role} />
			</Box>
			<WeekTable weeks={data.weeks} />
		</>
	)
}
