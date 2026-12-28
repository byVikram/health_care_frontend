// src/features/admin/dashboard/overview/TodayBlocks.tsx
//
// Today's consults and home visits as split bars, and today's lab and medicine orders by step. Each opens its list.
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ROUTES } from '../../../../constants/routes'
import { DESK } from '../../../../styles/deskTokens'
import SplitBar from '../../shared/SplitBar'
import { todayParts } from '../../shared/todayParts'
import { CARD } from '../../verification/consoleStyles'
import { localDay, longDay } from '../dashboardFormat'
import Panel from '../Panel'
import type { DashboardToday, OrderPipeline } from '../types'

const STEP_LABELS: Record<string, string> = {
	placed: 'Placed',
	sample_collected: 'Sample collected',
	processing: 'At the lab',
	report_ready: 'Report ready',
	packed: 'Packed',
	out_for_delivery: 'Out for delivery',
	delivered: 'Delivered',
}

const OPEN = { display: 'block', color: 'inherit', textDecoration: 'none' } as const

function Pipeline({ title, pipeline }: { title: string; pipeline: OrderPipeline }) {
	const left = [
		pipeline.attention ? `${pipeline.attention} need attention` : '',
		pipeline.cancelled ? `${pipeline.cancelled} cancelled` : '',
	]
		.filter(Boolean)
		.join(' · ')
	return (
		<Box
			sx={{
				...CARD,
				borderRadius: '12px',
				height: '100%',
				boxSizing: 'border-box',
				p: '12px',
				display: 'flex',
				flexDirection: 'column',
				gap: '8px',
			}}
		>
			<Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '8px' }}>
				<Box component="h3" sx={{ m: 0, fontSize: 14, fontWeight: 800 }}>
					{title}
				</Box>
				<Box sx={{ fontSize: 13, color: DESK.muted }}>{pipeline.total} today</Box>
			</Box>
			<Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '6px' }}>
				{Object.entries(pipeline.steps).map(([step, count]) => (
					<Box key={step} sx={{ bgcolor: DESK.primaryTint, borderRadius: '8px', p: '6px 8px' }}>
						<Box sx={{ fontSize: 16, fontWeight: 800 }}>{count}</Box>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>{STEP_LABELS[step] ?? step}</Box>
					</Box>
				))}
			</Box>
			{left && <Box sx={{ fontSize: 12, fontWeight: 700, color: DESK.warning }}>{left}</Box>}
		</Box>
	)
}

export default function TodayBlocks({ today }: { today: DashboardToday }) {
	const { date, consults, visits, lab, pharmacy } = today
	if (!consults && !visits && !lab && !pharmacy) return null
	// the lists' own date filter, set to today
	const day = 'period=today'

	const open = (key: string, to: string, block: ReactNode) => (
		<Box key={key} component={Link} to={to} sx={OPEN}>
			{block}
		</Box>
	)

	return (
		<Panel title={`Today · ${longDay(localDay(date))}`} caption="Always shows today">
			<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '10px' }}>
				{consults &&
					open(
						'consults',
						`${ROUTES.ADMIN.APPOINTMENTS}?${day}`,
						<SplitBar
							compact
							title="Doctor consults"
							caption={`${consults.total} today`}
							parts={todayParts(consults)}
						/>
					)}
				{visits &&
					open(
						'visits',
						`${ROUTES.ADMIN.ANCILLARY}?${day}`,
						<SplitBar
							compact
							title="Ancillary visits"
							caption={`${visits.total} today`}
							parts={todayParts(visits)}
						/>
					)}
				{lab &&
					open(
						'lab',
						`${ROUTES.ADMIN.LAB_ORDERS}?${day}&by=collection`,
						<Pipeline title="Lab orders" pipeline={lab} />
					)}
				{pharmacy &&
					open(
						'pharmacy',
						`${ROUTES.ADMIN.PHARMACY_ORDERS}?${day}`,
						<Pipeline title="Pharmacy orders" pipeline={pharmacy} />
					)}
			</Box>
		</Panel>
	)
}
