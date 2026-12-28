// src/features/admin/dashboard/insights/InsightsTab.tsx
//
// The super admin's figures for a period. The period is in the address bar, so a view can be shared or come back to.
import { Alert, Box, CircularProgress } from '@mui/material'
import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import DateRangeFilter from '../../../../components/common/FilterBar/DateRangeFilter'
import { rangeFrom, rangeParams, rangeText, type DatePreset } from '../../../../components/common/FilterBar/dateRange'
import { DESK } from '../../../../styles/deskTokens'
import { getDashboardInsights } from '../dashboardService'
import type { Insights } from '../types'
import ActivitySection from './ActivitySection'
import GrowthSection from './GrowthSection'
import TeamTable from './TeamTable'
import ValueSection from './ValueSection'

const USUAL: DatePreset = '12w'
const CHOICES: DatePreset[] = ['4w', '8w', '12w', 'custom']

export default function InsightsTab() {
	const [params, setParams] = useSearchParams()
	const asked = rangeFrom(Object.fromEntries(params), USUAL)
	// an address with a choice this page does not have falls back to the usual one
	const range = CHOICES.includes(asked.preset) && asked.from ? asked : rangeFrom({}, USUAL)
	const { from, to } = range
	const [loaded, setLoaded] = useState<{ key: string; data?: Insights; error?: string } | null>(null)
	const key = `${from}:${to}`

	useEffect(() => {
		let current = true
		const load = async () => {
			try {
				const data = await getDashboardInsights(from, to)
				if (current) setLoaded({ key: `${from}:${to}`, data })
			} catch (err: unknown) {
				const error = err instanceof Error ? err.message : 'Could not load the figures'
				if (current) setLoaded({ key: `${from}:${to}`, error })
			}
		}
		void load()
		return () => {
			current = false
		}
	}, [from, to])

	const fresh = loaded?.key === key ? loaded : null

	return (
		<>
			<Box
				sx={{
					display: 'flex',
					flexWrap: 'wrap',
					justifyContent: 'space-between',
					alignItems: 'center',
					gap: '10px',
				}}
			>
				<Box sx={{ fontSize: 14, color: DESK.muted }}>
					Everything on this tab follows the date range · {rangeText(range).toLowerCase()}
				</Box>
				<DateRangeFilter
					value={range}
					only={CHOICES}
					onApply={(next) =>
						setParams(
							(current) => {
								const query = new URLSearchParams(current)
								for (const [name, value] of Object.entries(rangeParams(next, USUAL))) {
									if (value) query.set(name, value)
									else query.delete(name)
								}
								return query
							},
							{ replace: true }
						)
					}
				/>
			</Box>

			{fresh?.error && <Alert severity="error">{fresh.error}</Alert>}
			{!fresh && (
				<Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
					<CircularProgress aria-label="Loading the figures" />
				</Box>
			)}
			{fresh?.data && (
				<>
					<Box>
						<Box component="h2" sx={{ m: 0, fontSize: 18, fontWeight: 800 }}>
							Bookings and value
						</Box>
						<Box sx={{ fontSize: 13, color: DESK.muted }}>
							What patients booked, counted by the day they booked. No payment is taken in the app yet.
						</Box>
					</Box>
					<ValueSection data={fresh.data} />
					<ActivitySection data={fresh.data} />
					<GrowthSection data={fresh.data} />
					<TeamTable team={fresh.data.team} period={rangeText(range).toLowerCase()} />
				</>
			)}
		</>
	)
}
