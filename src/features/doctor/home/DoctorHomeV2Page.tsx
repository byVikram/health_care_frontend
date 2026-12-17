// src/features/doctor/home/DoctorHomeV2Page.tsx
//
// Doctor Dashboard V2 (route ROUTES.PORTAL.HOME_V2; Dashboard V1, PortalPage, is untouched). The doctor's day at a glance: the header with
// the day's progress, "Up next" and "Later today" from today's appointments, "Needs your action" (booking requests and open public
// questions), the open questions, Health reads and Communities. Everything is read from the backend through the same calls as the mobile
// app's doctor Home and the web Schedule page; the buttons use the Schedule page's actions (check in, start consult, start video).
// Left out because nothing in the API backs them: the patient's condition / allergy tags, the call button, "Prescriptions to sign",
// the red-flag chip on a question and Health reads' Write button.
import { useMemo, useState } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { Box } from '@mui/material'
import { useAuth } from '../../../hooks/useAuth'
import { USER_ROLES } from '../../../constants/constants'
import { ROUTES } from '../../../constants/routes'
import { DESK } from '../../../styles/deskTokens'
import { customScrollbar } from '../../../styles/commonStyles'
import AppSkeleton from '../../../components/common/Skeleton/AppSkeleton'
import DeskButton from '../../../components/common/Button/DeskButton'
import { buildS3Url } from '../../../utils/s3'
import type { Appointment } from '../../../types/appointment'
import useScheduleActions from '../../schedule/useScheduleActions'
import { buildRowVM, isListed, type ScheduleRowVM } from '../../schedule/scheduleView'
import { isVideoMode } from '../../schedule/scheduleUtils'
import { clinicTodayIso } from '../appointmentRules'
import useDoctorHomeData from './useDoctorHomeData'
import DoctorHomeHeader from './DoctorHomeHeader'
import ScopePicker, { type HomeScope } from './ScopePicker'
import UpNextCard from './UpNextCard'
import LaterTodayList from './LaterTodayList'
import NeedsActionCard from './NeedsActionCard'
import PatientQuestionsCard from './PatientQuestionsCard'
import LearnSection from './LearnSection'
import PromoCarousel from './PromoCarousel'
import { CardNote, SectionHead } from './homeCommon'
import { cardSx } from './homeStyles'

/** The appointments that belong to a scope: every clinic and video, video only, or one clinic's in-clinic visits. */
const inScope = (apt: Appointment, scope: HomeScope): boolean => {
	if (scope === 'all') return true
	if (scope === 'video') return isVideoMode(apt.appointment_mode)
	return !isVideoMode(apt.appointment_mode) && apt.hospital?.id === scope
}

export default function DoctorHomeV2Page() {
	const { role } = useAuth()
	if (role !== USER_ROLES.DOCTOR) return <Navigate to={ROUTES.ROOT} replace />
	return <DoctorHome />
}

function DoctorHome() {
	const navigate = useNavigate()
	const { user } = useAuth()
	const todayIso = clinicTodayIso()
	const [scope, setScope] = useState<HomeScope>('all')

	const data = useDoctorHomeData(todayIso)
	const actions = useScheduleActions(data.refresh, data.setAppointmentStatus)

	const todayVMs = useMemo(
		() =>
			(data.todayRows ?? [])
				.filter((apt) => isListed(apt, data.referred) && inScope(apt, scope))
				.sort((a, b) => (a.start_time ?? '').localeCompare(b.start_time ?? ''))
				.map((apt) => buildRowVM(apt, data.referred, todayIso)),
		[data.todayRows, data.referred, scope, todayIso]
	)

	// Today's visits per scope, for the "Showing" menu.
	const scopeCounts = useMemo(() => {
		const listed = (data.todayRows ?? []).filter((apt) => isListed(apt, data.referred))
		const counts: Record<string, number> = { all: listed.length, video: 0 }
		for (const apt of listed) {
			if (isVideoMode(apt.appointment_mode)) counts.video += 1
			else if (apt.hospital?.id) counts[apt.hospital.id] = (counts[apt.hospital.id] ?? 0) + 1
		}
		return counts
	}, [data.todayRows, data.referred])

	const seen = todayVMs.filter((vm) => vm.state === 'done').length
	// Still to be seen, earliest first: a patient who has not arrived is in it too (with Check in); finished visits and no-shows are not.
	const toGo = todayVMs.filter((vm) => !vm.finished)
	const [next, ...later] = toGo

	// "Token 06": the visit's place in today's in-clinic queue (a video visit has none).
	const queue = todayVMs.filter((vm) => !vm.video)
	const tokenOf = (vm: ScheduleRowVM) => {
		const i = queue.findIndex((q) => q.id === vm.id)
		return i < 0 ? undefined : String(i + 1).padStart(2, '0')
	}

	const loading = data.todayRows === null && !data.todayFailed
	const failed = data.todayRows === null && data.todayFailed

	// Patient info: straight into the consultation once the patient's code was entered, else the Schedule on that appointment.
	const openPatient = (vm: ScheduleRowVM) => {
		if (vm.appt.access_verified && vm.appt.patient?.id) actions.openSummary(vm.appt)
		else navigate(`${ROUTES.SCHEDULE}?appointment_id=${vm.id}`)
	}

	const status = data.status
	const statusMessage =
		status && !status.profile_completed
			? { text: 'Complete your profile so patients can find and book you.', action: 'Complete profile' }
			: status && !status.is_verified
				? { text: 'Your profile is being verified. You will be listed once it is approved.', action: '' }
				: null

	return (
		<Box sx={{ bgcolor: DESK.page, color: DESK.ink, minHeight: 'calc(100vh - 64px)' }}>
			<Box
				sx={{
					width: '100%',
					px: { xs: '16px', md: '16px' },
					pt: { xs: '16px', md: '16px' },
						pb: { xs: '96px', lg: '16px' },
					display: 'flex',
					flexDirection: 'column',
					gap: '20px',
				}}
			>
				<DoctorHomeHeader
					name={user?.name || 'Doctor'}
					avatarSrc={buildS3Url(user?.avatar) || undefined}
					todayIso={todayIso}
					loading={loading}
					seen={seen}
					toGo={toGo.length}
					scopeSlot={
						<ScopePicker clinics={data.clinics} scope={scope} onScope={setScope} counts={scopeCounts} />
					}
				/>

				{statusMessage ? (
					<Box
						sx={{
							display: 'flex',
							flexWrap: 'wrap',
							alignItems: 'center',
							gap: '12px',
							p: '14px 18px',
							borderRadius: '16px',
							bgcolor: DESK.warningSoft,
							border: `1px solid ${DESK.warningLine}`,
							color: DESK.warning,
							fontSize: 14,
							fontWeight: 700,
						}}
					>
						<Box sx={{ flexGrow: 1 }}>{statusMessage.text}</Box>
						{statusMessage.action ? (
							<DeskButton
								label={statusMessage.action}
								kind="secondary"
								size="md"
								fullWidth={false}
								onClick={() => navigate(ROUTES.PORTAL.PROFILE)}
							/>
						) : null}
					</Box>
				) : null}

				<Box
					sx={{
						display: 'grid',
						gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: 'minmax(0, 1fr) minmax(440px, 33%)' },
						gap: '16px',
						alignItems: 'start',
					}}
				>
					{/* Main column */}
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
						<Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
							<SectionHead
								title="Up next"
								note={loading ? undefined : `${seen} of ${todayVMs.length} patients seen today`}
								action={{ label: 'Full schedule', onClick: () => navigate(ROUTES.SCHEDULE) }}
							/>
							{loading ? (
								<AppSkeleton height={220} sx={{ borderRadius: '20px' }} />
							) : failed ? (
								<Box sx={cardSx}>
									<CardNote text="Couldn’t load today’s appointments." onRetry={data.refresh} />
								</Box>
							) : next ? (
								<UpNextCard
									actions={actions}
									vm={next}
									token={tokenOf(next)}
									busy={actions.busyIds.has(next.id)}
									onMain={() => next.main && actions.runMain(next, next.main)}
									onInfo={() => openPatient(next)}
								/>
							) : (
								<Box sx={cardSx}>
									<CardNote
										text={
											todayVMs.length > 0
												? 'All of today’s patients are seen.'
												: 'No appointments today.'
										}
									/>
								</Box>
							)}
						</Box>

						{loading ? (
							<Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
								<SectionHead title="Later today" />
								<Box sx={{ ...cardSx, display: 'flex', flexDirection: 'column', gap: '10px', p: '12px 16px' }}>
									{[0, 1, 2].map((i) => (
										<AppSkeleton key={i} height={56} sx={{ borderRadius: '12px' }} />
									))}
								</Box>
							</Box>
						) : later.length > 0 ? (
							<Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
								<SectionHead
									title="Later today"
									note={later.length}
									action={{ label: 'View all', onClick: () => navigate(ROUTES.SCHEDULE) }}
								/>
								<LaterTodayList
									actions={actions}
									items={later}
									tokenOf={tokenOf}
									busyIds={actions.busyIds}
									onMain={actions.runMain}
									onOpen={openPatient}
								/>
							</Box>
						) : null}

						<LearnSection
							onViewAllReads={(type) => navigate(`${ROUTES.BLOGS.LIST}?type=${type}`)}
							onExplore={() => navigate(ROUTES.COMMUNITIES.LIST)}
							onOpenGroup={(group) => navigate(ROUTES.COMMUNITIES.DETAIL.replace(':groupId', group.id))}
						/>

						<PatientQuestionsCard
							items={data.questions?.items ?? null}
							failed={data.questionsFailed && !data.questions}
							onOpen={(id) => navigate(ROUTES.PUBLIC.HEALTH_QUESTION_DETAIL.replace(':id', id))}
							onViewAll={() => navigate(ROUTES.PUBLIC.HEALTH_QUESTIONS)}
						/>
					</Box>

					{/* Side column */}
					{/* Stays in view while the main column scrolls (below the 64px navbar); scrolls by itself if it is taller than the screen. */}
					<Box
						sx={{
							display: 'flex',
							flexDirection: 'column',
							gap: '20px',
							minWidth: 0,
							position: { lg: 'sticky' },
							top: { lg: 80 },
							maxHeight: { lg: 'calc(100vh - 96px)' },
							overflowY: { lg: 'auto' },
							...customScrollbar,
						}}
					>
						<NeedsActionCard
							requests={data.requests}
							requestsLoaded={data.requestsLoaded}
							requestsFailed={data.requestsFailed}
							questionsTotal={data.questions ? data.questions.total : null}
							onRequests={() => navigate(ROUTES.SCHEDULE)}
							onQuestions={() => navigate(ROUTES.PUBLIC.HEALTH_QUESTIONS)}
						/>
						<PromoCarousel />
					</Box>
				</Box>
			</Box>
			{actions.dialogs}
		</Box>
	)
}
