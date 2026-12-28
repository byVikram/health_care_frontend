// src/features/admin/dashboard/officer/OfficerView.tsx
//
// A verification officer's home page: four figures, their queue, what they decided, and their week.
import { Alert, Box, CircularProgress } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import StatTile from '../../../../components/common/StatTile/StatTile'
import { ROUTES } from '../../../../constants/routes'
import { DESK } from '../../../../styles/deskTokens'
import { BUTTON } from '../../verification/consoleStyles'
import { waitingText } from '../../verification/verificationFormat'
import { claimApplication } from '../../verification/verificationService'
import { getOfficerDashboard } from '../dashboardService'
import type { OfficerDashboard } from '../types'
import MyDecisions from './MyDecisions'
import MyQueue from './MyQueue'
import MyWeek from './MyWeek'
import { reviewPath } from './reviewPath'

const SMALL = { ...BUTTON, height: 32, px: '12px', fontSize: 13, fontWeight: 800 } as const

export default function OfficerView() {
	const navigate = useNavigate()
	const [data, setData] = useState<OfficerDashboard | null>(null)
	const [error, setError] = useState<string | null>(null)
	const [picking, setPicking] = useState(false)

	const load = useCallback(async () => {
		try {
			setData(await getOfficerDashboard())
		} catch (err: unknown) {
			setError(err instanceof Error ? err.message : 'Could not load the dashboard')
		}
	}, [])

	useEffect(() => {
		const first = async () => load()
		void first()
	}, [load])

	const pickUp = async (oldest: NonNullable<OfficerDashboard['unassigned']['oldest']>) => {
		setPicking(true)
		try {
			await claimApplication(oldest.type, oldest.id)
			navigate(reviewPath(oldest))
		} catch {
			// somebody else was first (the server says so in a toast): show what is left
			await load()
		} finally {
			setPicking(false)
		}
	}

	if (error) return <Alert severity="error">{error}</Alert>
	if (!data) {
		return (
			<Box sx={{ display: 'flex', justifyContent: 'center', py: 6 }}>
				<CircularProgress aria-label="Loading the dashboard" />
			</Box>
		)
	}

	const { ready, waiting, unassigned, waiting_too_long: late, week } = data
	const decided = week.reduce(
		(sum, day) => ({
			approved: sum.approved + day.approved,
			sent_back: sum.sent_back + day.sent_back,
			rejected: sum.rejected + day.rejected,
		}),
		{ approved: 0, sent_back: 0, rejected: 0 }
	)
	const oldest = unassigned.oldest

	return (
		<>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'stretch' }}>
				<StatTile
					label="In my queue"
					value={ready.length + waiting.length}
					note={`${ready.length} ready to review · ${waiting.length} waiting on applicant`}
				/>
				<StatTile
					label={`Waiting over ${late.hours} hrs`}
					value={late.count}
					note={
						late.oldest
							? `Oldest: ${late.oldest.name}, ${waitingText(late.oldest.waiting_hours)}`
							: 'Nothing waiting that long'
					}
					noteColor={late.count ? DESK.danger : DESK.success}
				/>
				<StatTile
					label="Unassigned in my scope"
					value={unassigned.count}
					note={
						<>
							{unassigned.count ? 'Waiting for an officer' : 'Nothing to pick up'}
							{oldest && (
								<Box component="span" sx={{ display: 'flex', gap: '8px', mt: '6px' }}>
									<Box
										component="button"
										type="button"
										disabled={picking}
										onClick={() => void pickUp(oldest)}
										sx={{ ...SMALL, border: 0, bgcolor: DESK.primary, color: DESK.raised }}
									>
										Pick up oldest
									</Box>
									<Box
										component={Link}
										to={`${ROUTES.ADMIN.VERIFICATIONS}?assigned=unassigned`}
										sx={SMALL}
									>
										See all
									</Box>
								</Box>
							)}
						</>
					}
				/>
				<StatTile
					label="Decided this week"
					value={decided.approved + decided.sent_back + decided.rejected}
					note={`${decided.approved} approved · ${decided.sent_back} sent back · ${decided.rejected} rejected`}
				/>
			</Box>

			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: { xs: '1fr', lg: 'minmax(0, 1.7fr) minmax(280px, 1fr)' },
					gap: '16px',
					alignItems: 'start',
				}}
			>
				<MyQueue ready={ready} waiting={waiting} />
				<MyDecisions decisions={data.recent} />
			</Box>
			<MyWeek week={week} />
		</>
	)
}
