// src/features/admin/dashboard/insights/ActivitySection.tsx
//
// Cancellations, returning patients, prescriptions that became orders, ratings and the busiest professionals.
import { Box } from '@mui/material'
import { Link, generatePath } from 'react-router-dom'
import { ROUTES } from '../../../../constants/routes'
import { DESK } from '../../../../styles/deskTokens'
import Panel from '../Panel'
import { rupees } from '../dashboardFormat'
import type { Insights, TopProfessional } from '../types'
import { count, percent } from './format'
import ShareRows from './ShareRows'

const WHO: Record<Insights['cancellations']['who'][number]['key'], string> = {
	patient: 'Patient',
	doctor: 'Doctor',
	provider: 'Ancillary provider',
	admin: 'Admin team',
	automatic: 'Automatically, nobody took it',
}

const PAIR = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(320px, 1fr))', gap: '16px' } as const
const SMALL_HEAD = { fontSize: 13, fontWeight: 800, color: DESK.muted } as const
const NOTE = { fontSize: 12, color: DESK.muted } as const
const LINK = { color: DESK.primary, fontWeight: 800, fontSize: 13, textDecoration: 'none' } as const

function Cancellations({ data }: { data: Insights['cancellations'] }) {
	// "nobody took it" is shown only when it happened
	const who = data.who.filter((row) => row.key !== 'automatic' || row.count)
	return (
		<Panel
			title="Cancellations"
			caption={
				<Box component={Link} to={ROUTES.ADMIN.APPOINTMENTS} sx={LINK}>
					Appointments
				</Box>
			}
		>
			<Box sx={NOTE}>
				{count(data.count)} of {count(data.of)} consults and visits cancelled
				{data.of ? ` · ${Math.round((data.count / data.of) * 1000) / 10}%` : ''}
			</Box>
			{data.count > 0 && (
				<>
					<Box sx={SMALL_HEAD}>Who cancelled</Box>
					<ShareRows
						rows={who.map((row) => ({
							label: WHO[row.key],
							value: count(row.count),
							share: percent(row.count, data.count),
						}))}
					/>
					<Box sx={SMALL_HEAD}>Top reasons</Box>
					<Box>
						{data.reasons.map((row) => (
							<Box
								key={row.reason}
								sx={{
									display: 'flex',
									justifyContent: 'space-between',
									gap: '8px',
									py: '5px',
									fontSize: 13,
									borderTop: `1px solid ${DESK.lineSoft}`,
								}}
							>
								<span>{row.reason}</span>
								<b>{count(row.count)}</b>
							</Box>
						))}
					</Box>
				</>
			)}
		</Panel>
	)
}

function Returning({ data }: { data: Insights['returning'] }) {
	const share = percent(data.returning, data.bookings)
	return (
		<Panel title="Returning patients">
			{data.bookings === 0 ? (
				<Box sx={NOTE}>No bookings in this period.</Box>
			) : (
				<>
					<Box>
						<Box component="span" sx={{ fontSize: 30, fontWeight: 800 }}>
							{share}%
						</Box>{' '}
						<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
							of {count(data.bookings)} bookings
						</Box>
					</Box>
					<ShareRows
						rows={[
							{ label: 'Returning', value: count(data.returning), share },
							{
								label: 'First booking',
								value: count(data.bookings - data.returning),
								share: 100 - share,
							},
						]}
					/>
				</>
			)}
			<Box sx={NOTE}>
				A booking counts as returning if the same patient (or someone in their family) booked anything earlier.
			</Box>
		</Panel>
	)
}

function Prescriptions({ data }: { data: Insights['prescriptions'] }) {
	const rows = [
		{
			key: 'medicines',
			title: 'Medicines',
			color: DESK.amber,
			what: 'medicines',
			done: 'ordered',
			...data.medicines,
		},
		{ key: 'lab', title: 'Lab tests', color: DESK.lilac, what: 'lab tests', done: 'booked', ...data.lab },
	]
	return (
		<Panel title="Prescriptions turned into orders">
			{rows.map((row) => (
				<Box key={row.key}>
					<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
						<Box sx={{ fontSize: 14, fontWeight: 800 }}>{row.title}</Box>
						<Box sx={{ fontSize: 20, fontWeight: 800 }}>
							{row.prescriptions ? `${percent(row.ordered, row.prescriptions)}%` : '—'}
						</Box>
					</Box>
					<Box sx={{ height: 8, my: '6px', borderRadius: '999px', bgcolor: DESK.chip, overflow: 'hidden' }}>
						<Box
							sx={{
								height: '100%',
								width: `${percent(row.ordered, row.prescriptions)}%`,
								bgcolor: row.color,
							}}
						/>
					</Box>
					<Box sx={NOTE}>
						{row.prescriptions
							? `${count(row.prescriptions)} prescriptions with ${row.what} · ${count(row.ordered)} ${row.done} · ${rupees(row.value)}`
							: `No prescriptions with ${row.what} in this period`}
					</Box>
				</Box>
			))}
		</Panel>
	)
}

function Ratings({ data }: { data: Insights['ratings'] }) {
	return (
		<Panel
			title="Ratings"
			caption={
				<Box component={Link} to={ROUTES.ADMIN.REVIEWS} sx={LINK}>
					Reviews
				</Box>
			}
		>
			<Box>
				<Box component="span" sx={{ fontSize: 30, fontWeight: 800 }}>
					{data.average === null ? '—' : `★ ${data.average}`}
				</Box>{' '}
				<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
					from {count(data.count)} new reviews
				</Box>
			</Box>
			<ShareRows
				color={DESK.amber}
				rows={data.stars.map((row) => ({
					label: `${row.stars}★`,
					value: `${percent(row.count, data.count)}%`,
					share: percent(row.count, data.count),
				}))}
			/>
		</Panel>
	)
}

function Top({ title, rows, route }: { title: string; rows: TopProfessional[]; route: string }) {
	return (
		<Panel title={title} caption="By bookings">
			{rows.length === 0 && <Box sx={NOTE}>No bookings in this period.</Box>}
			<Box>
				{rows.map((row, index) => (
					<Box
						key={row.id}
						component={Link}
						to={generatePath(route, { id: row.id })}
						sx={{
							display: 'grid',
							gridTemplateColumns: '20px minmax(0, 1fr) 56px 40px',
							alignItems: 'center',
							gap: '10px',
							py: '8px',
							borderTop: index ? `1px solid ${DESK.lineSoft}` : 0,
							color: DESK.ink,
							textDecoration: 'none',
						}}
					>
						<Box sx={{ fontSize: 13, fontWeight: 800, color: DESK.muted }}>{index + 1}</Box>
						<Box sx={{ minWidth: 0 }}>
							<Box sx={{ fontSize: 14, fontWeight: 800 }}>{row.name}</Box>
							<Box sx={NOTE}>{[row.about, row.area].filter(Boolean).join(' · ')}</Box>
						</Box>
						<Box sx={{ fontSize: 13, textAlign: 'right' }}>
							{row.rating === null ? '—' : `★ ${row.rating}`}
						</Box>
						<Box sx={{ fontSize: 14, fontWeight: 800, textAlign: 'right' }}>{count(row.count)}</Box>
					</Box>
				))}
			</Box>
		</Panel>
	)
}

export default function ActivitySection({ data }: { data: Insights }) {
	return (
		<>
			<Box sx={PAIR}>
				<Cancellations data={data.cancellations} />
				<Returning data={data.returning} />
			</Box>
			<Box sx={PAIR}>
				<Prescriptions data={data.prescriptions} />
				<Ratings data={data.ratings} />
			</Box>
			<Box sx={PAIR}>
				<Top title="Top doctors" rows={data.top_doctors} route={ROUTES.ADMIN.DOCTOR} />
				<Top title="Top ancillary providers" rows={data.top_providers} route={ROUTES.ADMIN.PROVIDER} />
			</Box>
		</>
	)
}
