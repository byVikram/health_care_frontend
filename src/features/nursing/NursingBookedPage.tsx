// src/features/nursing/NursingBookedPage.tsx
//
// Nursing care, step 3 "Booked" (a Later order; design: booking confirmation.html, Desktop 3 for one visit, Desktop 6 for several): what was booked,
// what happens next (a nurse is assigned an hour before each visit, a start code is shown on the booking), "Add to calendar" and the way on to the booking. The order is loaded by its id from the URL, so a refresh keeps it.
import { useState } from 'react'
import { Box } from '@mui/material'
import { toast } from 'react-toastify'
import { useNavigate, useParams } from 'react-router-dom'
import DeskButton from '../../components/common/Button/DeskButton'
import ReasonDialog, { type ReasonOutcome } from '../../components/common/Modal/ReasonDialog'
import BookingConfirmed from '../../components/common/BookingConfirmed/BookingConfirmed'
import AppSkeleton from '../../components/common/Skeleton/AppSkeleton'
import { ROUTES } from '../../constants/routes'
import { DESK, DESK_ICONS } from '../../styles/deskTokens'
import PatientPageShell from '../../components/layout/PatientPageShell'
import { downloadVisitCalendar } from '../booking/visitCalendar'
import { inr, timeLabel } from '../booking/bookingFormat'
import { BOOKING_CARD } from '../booking/bookingStyles'
import { NursingVisitsBooked } from './components/NursingVisitsView'
import { NursingRescheduleDialog } from './components/NursingVisitDialogs'
import { SEARCH_CANCEL_REASONS } from './nursingConstants'
import { cancelOrder, nursingErrorMessage, rescheduleVisit } from './nursingService'
import { dayLabel, leadText } from './nursingTime'
import { orderPolicyOf } from './nursingVisit'
import { useNursingOrder } from './useNursingOrder'
import { carePath } from './careServices'
import { useCareService } from './useCareService'
import { NO_BACK, useOneShotPage } from '../../hooks/useGoBack'
import { orderCode } from '../../utils/orderCode'

export default function NursingBookedPage() {
	useOneShotPage()
	const { requestId } = useParams()
	const navigate = useNavigate()
	const care = useCareService()
	const { order, loading, error, reload } = useNursingOrder(requestId, { pollMs: 30000, pollWithSocketMs: 30000 })
	const [moving, setMoving] = useState(false)
	const [cancelOpen, setCancelOpen] = useState(false)
	const [busy, setBusy] = useState(false)

	// One call at a time; the server has the last word, so after it the order is read again whatever happened.
	const run = async (action: () => Promise<void>, done: string) => {
		setBusy(true)
		try {
			await action()
			toast.success(done)
			return true
		} catch (e) {
			toast.error(nursingErrorMessage(e))
			return false
		} finally {
			setBusy(false)
			void reload().catch(() => undefined)
		}
	}

	if (loading && !order) {
		return (
			<PatientPageShell maxWidth={820}>
				<AppSkeleton height={160} sx={{ borderRadius: '18px' }} />
			</PatientPageShell>
		)
	}

	// An old link, or an order that cannot be found: no green check for a booking that is not there.
	if (!order) {
		return (
			<PatientPageShell maxWidth={820}>
				<Box
					sx={{
						...BOOKING_CARD,
						p: '48px 24px',
						textAlign: 'center',
						display: 'flex',
						flexDirection: 'column',
						alignItems: 'center',
						gap: '10px',
					}}
				>
					<Box component="b" sx={{ fontSize: 20 }}>
						We could not find this booking
					</Box>
					<Box component="span" sx={{ fontSize: 14, color: DESK.muted }}>
						{error ?? 'It may have been removed.'}
					</Box>
					<Box sx={{ mt: '6px', width: 220 }}>
						<DeskButton
							label="Back to my bookings"
							kind="primary"
							onClick={() => navigate(`${ROUTES.BOOKINGS}?category=ancillary`, NO_BACK)}
						/>
					</Box>
				</Box>
			</PatientPageShell>
		)
	}

	const visits = order.visits ?? []
	const policy = orderPolicyOf(order)
	const serviceName = order?.package?.name ?? order?.services?.map((s) => s.name).join(', ') ?? care.sentence
	const crumb = { section: care.title, to: carePath(care.key, 'home') }
	const ref = orderCode(order.request_public_id)
	const patient = order.patient?.name ?? order.patientName ?? 'You'
	const address = order.address?.street_address ?? ''
	const openOrder = (visitId?: string) => {
		if (!requestId) return
		const path = carePath(care.key, 'order', requestId)
		navigate(visitId ? `${path}?visit=${visitId}` : path, { replace: true })
	}

	const calendarOf = (v: (typeof visits)[number]) => ({
		orderId: `${ref}-${v.index}`,
		title: `${care.sentence} visit · ${serviceName}`,
		date: v.date,
		time: timeLabel(v.start_time),
		end: v.end_time ? timeLabel(v.end_time) : undefined,
		location: address,
		notes: `A ${care.noun} is assigned an hour before the visit. Pay after the visit.`,
	})
	const addAllToCalendar = () => {
		visits.forEach((v) => downloadVisitCalendar(calendarOf(v)))
		toast.success(visits.length > 1 ? 'Calendar files downloaded' : 'Calendar file downloaded')
	}

	if (visits.length !== 1) {
		return (
			<NursingVisitsBooked
				order={order}
				noun={care.noun}
				crumb={crumb}
				onViewVisit={(v) => openOrder(v.visit_public_id)}
				onViewBooking={() => navigate(`${ROUTES.BOOKINGS}?category=ancillary`, NO_BACK)}
				onBackHome={() => navigate(ROUTES.ROOT, NO_BACK)}
				onAddAllToCalendar={addAllToCalendar}
			/>
		)
	}

	const visit = visits[0]
	const perVisit = order.totals?.per_visit ?? order.totals?.total ?? 0
	const lead = leadText(policy.assignLeadMinutes)
	return (
		<>
			<BookingConfirmed
				crumbs={{ ...crumb, page: 'Visit booked' }}
				hero={{
					eyebrow: 'VISIT BOOKED',
					title: `Your ${care.noun === 'nurse' ? 'nursing' : care.noun} visit is booked`,
					sub: `${dayLabel(visit.date)} at ${timeLabel(visit.start_time)}. We’ll assign a ${care.noun} ${lead} before and send their name, photo and start code.`,
					tone: 'ok',
					sentNote: 'Details sent by SMS and to your email',
				}}
				ticket={{
					label: `${care.title} visit`,
					icon: DESK_ICONS.homeCare,
					title: serviceName,
					sub: `At your home · Supplies included`,
					chip: {
						label: `${care.noun.charAt(0).toUpperCase()}${care.noun.slice(1)} assigned ${lead} before`,
						tone: 'move',
					},
					facts: [
						{ label: 'When', value: timeLabel(visit.start_time), sub: dayLabel(visit.date), big: true },
						{ label: 'For', value: patient },
						{ label: 'Where', value: order.address?.label ?? 'Home', sub: address },
					],
					bookingId: ref,
					actions: [
						{ label: 'Add to calendar', icon: DESK_ICONS.calendar, onClick: addAllToCalendar },
						// what can still be done comes from the server (a visit already sent to nurses cannot be moved)
						...(visit.can_reschedule && order.visit_edits !== false
							? [{ label: 'Reschedule', icon: DESK_ICONS.calendar, onClick: () => setMoving(true) }]
							: []),
						...(visit.can_cancel
							? [{ label: 'Cancel', danger: true, onClick: () => setCancelOpen(true) }]
							: []),
					],
				}}
				stepsTitle="What happens next"
				steps={[
					{
						title: `A ${care.noun} is assigned`,
						body: `${lead} before the visit you’ll see their name, photo and rating.`,
					},
					{
						title: 'Share the code',
						body: `Tell the ${care.noun} the start code at the door so the visit can begin.`,
					},
					{ title: 'Pay after the visit', body: 'By UPI or cash, once the visit is done.' },
				]}
				payment={{
					lines: [
						{ label: serviceName, value: inr(perVisit) },
						{ label: 'Visit fee', value: 'Free', good: true },
					],
					totalLabel: 'To pay after the visit',
					total: inr(perVisit),
					note: 'Nothing is charged now. Pay by UPI or cash once the visit is done.',
				}}
				actions={{
					primary: {
						label: 'My bookings',
						onClick: () => navigate(`${ROUTES.BOOKINGS}?category=ancillary`, NO_BACK),
					},
					secondary: { label: 'Back to home', onClick: () => navigate(ROUTES.ROOT, NO_BACK) },
				}}
			/>
			{moving ? (
				<NursingRescheduleDialog
					open
					visit={visit}
					visits={visits}
					policy={policy}
					busy={busy}
					onClose={() => setMoving(false)}
					onConfirm={async (date, time) => {
						if (
							await run(
								() => rescheduleVisit(order.request_public_id, visit.visit_public_id, date, time),
								'Visit moved'
							)
						)
							setMoving(false)
					}}
				/>
			) : null}
			<ReasonDialog
				open={cancelOpen}
				title="Cancel this booking?"
				sub="Nothing is charged."
				reasons={SEARCH_CANCEL_REASONS}
				okLabel="Cancel booking"
				danger
				onClose={() => setCancelOpen(false)}
				onConfirm={async (reason): Promise<ReasonOutcome> => {
					try {
						await cancelOrder(order.request_public_id, reason)
						return { ok: true, message: 'Your booking was cancelled' }
					} catch (e) {
						return { ok: false, error: nursingErrorMessage(e) }
					} finally {
						// what is allowed may have changed (a nurse may have accepted meanwhile)
						void reload().catch(() => undefined)
					}
				}}
			/>
		</>
	)
}
