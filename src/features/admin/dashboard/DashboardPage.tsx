// src/features/admin/dashboard/DashboardPage.tsx
//
// The console's home page. What it holds goes by the admin's role: the server sends only the blocks they may see.
import { Alert, Box, CircularProgress } from '@mui/material'
import { useEffect, useState } from 'react'
import { useOutletContext, useSearchParams } from 'react-router-dom'
import UnderlineTabs from '../../../components/common/Tabs/UnderlineTabs'
import { USER_ROLES } from '../../../constants/constants'
import { useAuth } from '../../../hooks/useAuth'
import { DESK } from '../../../styles/deskTokens'
import { longDay } from './dashboardFormat'
import { getDashboardOverview } from './dashboardService'
import InsightsTab from './insights/InsightsTab'
import OfficerView from './officer/OfficerView'
import OverviewTab from './overview/OverviewTab'
import type { DashboardOverview } from './types'

const greeting = (hour: number) => (hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening')

export default function DashboardPage() {
	const { adminName } = useOutletContext<{ adminName: string | null }>()
	// a verification officer has their own home page: their queue, not the platform's day
	const { role } = useAuth()
	const officer = role === USER_ROLES.COMPLIANCE_ADMIN
	// money, growth and the team's work are the super admin's alone
	const superAdmin = role === USER_ROLES.SUPER_ADMIN
	const [params, setParams] = useSearchParams()
	const insights = superAdmin && params.get('tab') === 'insights'
	const [overview, setOverview] = useState<DashboardOverview | null>(null)
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		if (officer) return
		const load = async () => {
			try {
				setOverview(await getDashboardOverview())
			} catch (err: unknown) {
				setError(err instanceof Error ? err.message : 'Could not load the dashboard')
			}
		}
		void load()
	}, [officer])

	const now = new Date()
	const firstName = adminName?.trim().split(/\s+/)[0]

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px', color: DESK.ink }}>
			<Box>
				<Box component="h1" sx={{ m: 0, fontSize: 26, lineHeight: '32px', fontWeight: 800 }}>
					{greeting(now.getHours())}
					{firstName ? `, ${firstName}` : ''}
				</Box>
				<Box component="p" sx={{ m: '4px 0 0', fontSize: 14, color: DESK.muted }}>
					{longDay(now)}
					{officer ? '' : ' · here’s what needs your attention.'}
				</Box>
			</Box>

			{superAdmin && (
				<UnderlineTabs
					accent
					ariaLabel="Dashboard"
					value={insights ? 'insights' : 'overview'}
					onChange={(tab) => setParams(tab === 'insights' ? { tab } : {}, { replace: true })}
					options={[
						{ value: 'overview', label: 'Overview' },
						{ value: 'insights', label: 'Insights' },
					]}
				/>
			)}

			{insights && <InsightsTab />}
			{officer && <OfficerView />}
			{!officer && !insights && error && <Alert severity="error">{error}</Alert>}
			{!officer && !insights && !overview && !error && (
				<Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
					<CircularProgress aria-label="Loading the dashboard" />
				</Box>
			)}
			{!officer && !insights && overview && <OverviewTab overview={overview} />}
		</Box>
	)
}
