// src/features/admin/dashboard/overview/OverviewTab.tsx
import { Box } from '@mui/material'
import { DESK } from '../../../../styles/deskTokens'
import type { DashboardOverview } from '../types'
import AttentionCards from './AttentionCards'
import BookedValueBlock from './BookedValueBlock'
import TodayBlocks from './TodayBlocks'

export default function OverviewTab({ overview }: { overview: DashboardOverview }) {
	const { attention, today, value } = overview
	const nothing = attention.length === 0 && !today.consults && !today.visits && !today.lab && !today.pharmacy
	if (nothing) {
		return <Box sx={{ fontSize: 14, color: DESK.muted }}>There is nothing on the dashboard for your role.</Box>
	}
	return (
		<>
			{attention.length > 0 && <AttentionCards cards={attention} />}
			<TodayBlocks today={today} />
			{value && <BookedValueBlock value={value} />}
		</>
	)
}
