// src/features/nursing/NursingOrderPage.tsx
//
// A nursing booking, kept live (the native app's Booking details + Track visit screens in one page, in the Lab order page's layout):
//   - the status strip, decided by the server;
//   - a Book now order: the nurse (name, rating, experience, call), the start code to read out at the door, the completion code, the ETA;
//   - a Later order: one card per visit with its day, time, who comes and what can still be done (Reschedule, cancel visits), and the
//     code of the visit that is on (View visit);
//   - cancelling (a request that is still searching or one nurse-less order with a reason, or chosen visits of a scheduled order), Book again,
//     and a rating once a visit is completed.
// What can be done comes from the server (`can_cancel` / `can_reschedule` on each visit, `visit_edits` on the order): the page only shows it.
import { Box } from '@mui/material'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import BookingConfirmed, {
	type BookingConfirmedProps,
	type ConfirmedAction,
	type ConfirmedFact,
	type ConfirmedStep,
} from '../../components/common/BookingConfirmed/BookingConfirmed'
import DeskButton from '../../components/common/Button/DeskButton'
import DeskIcon from '../../components/common/Icon/DeskIcon'
import DeskDialog from '../../components/common/Modal/DeskDialog'
import ReasonDialog from '../../components/common/Modal/ReasonDialog'
import AppSkeleton from '../../components/common/Skeleton/AppSkeleton'
import StatusPill from '../../components/common/StatusPill/StatusPill'
import { ROUTES } from '../../constants/routes'
import { DESK, DESK_ICONS, type DeskTone } from '../../styles/deskTokens'
import PatientPageShell from '../../components/layout/PatientPageShell'
import { commaDate, dayNum, dowShort, inr, monShort, plural, timeLabel } from '../booking/bookingFormat'
import { BOOKING_CARD } from '../booking/bookingStyles'
import { NursingVisitDetail } from './components/NursingVisitsView'
import { NursingCancelVisitsDialog, NursingRescheduleDialog } from './components/NursingVisitDialogs'
import { nursingBooking } from './nursingBookingStore'
import { SEARCH_CANCEL_REASONS } from './nursingConstants'
import { restoreCartFromOrder } from './nursingRebook'
import {
	cancelOrder,
	cancelVisits,
	fetchReview,
	isScheduled,
	NO_MATCH_PATTERN,
	nursingErrorMessage,
	rescheduleVisit,
	submitReview,
	tipOf,
	totalWithTipOf,
	type NursingReview,
	type OrderVisit,
} from './nursingService'
import { dayLabel, minutesOf } from './nursingTime'
import {
	assignLine,
	currentVisitOf,
	fallbackTimeline,
	isCancelledStatus,
	isDoneStatus,
	isMissedStatus,
	isOpenVisit,
	nextVisitId,
	orderPolicyOf,
	visitChip,
} from './nursingVisit'
import NursingMatchingPage from './NursingMatchingPage'
import { useNursingOrder } from './useNursingOrder'
import { carePath } from './careServices'
import { useCareService } from './useCareService'
import { NO_BACK } from '../../hooks/useGoBack'
import { orderCode } from '../../utils/orderCode'

const statusLabels = (noun: string): Record<string, [string, DeskTone]> => {
	const N = noun.charAt(0).toUpperCase() + noun.slice(1)
	return {
		SEARCHING: [`Finding a ${noun}`, 'wait'],
		REQUESTED: [`Finding a ${noun}`, 'wait'],
		SCHEDULED_PENDING: ['Booked', 'ok'],
		SCHEDULED_CONFIRMED: ['Confirmed', 'ok'],
		ASSIGNED: [`${N} assigned`, 'ok'],
		NURSE_ASSIGNED: [`${N} assigned`, 'ok'],
		EN_ROUTE: [`${N} on the way`, 'move'],
		ARRIVED: [`${N} arrived`, 'move'],
		IN_PROGRESS: ['In progress', 'move'],
		VERIFICATION_PENDING: ['In progress', 'move'],
		COMPLETED: ['Completed', 'done'],
		NO_SHOW: ['Visit missed', 'bad'],
		UNASSIGNED: [`No ${noun} available`, 'bad'],
		EXPIRED: ['Expired', 'bad'],
		FAILED: ['Failed', 'bad'],
	}
}

const statusOf = (status: string, noun: string): [string, DeskTone] =>
	/CANCEL/.test(status)
		? ['Cancelled', 'bad']
		: (statusLabels(noun)[status] ?? [
				status
					.replace(/_/g, ' ')
					.toLowerCase()
					.replace(/^./, (c) => c.toUpperCase()),
				'quiet',
			])

function Stars({ value, onChange }: { value: number; onChange?: (v: number) => void }) {
	return (
		<Box role="radiogroup" aria-label="Rating" sx={{ display: 'flex', gap: '6px' }}>
			{[1, 2, 3, 4, 5].map((n) => (
				<Box
					key={n}
					component="button"
					type="button"
					role="radio"
					aria-checked={value === n}
					aria-label={`${n} star${n === 1 ? '' : 's'}`}
					disabled={!onChange}
					onClick={() => onChange?.(n)}
					sx={{
						border: 0,
						p: 0,
						bgcolor: 'transparent',
						fontSize: 30,
						lineHeight: 1,
						color: n <= value ? '#F5A623' : '#D5DCDD',
						cursor: onChange ? 'pointer' : 'default',
					}}
				>
					★
				</Box>
			))}
		</Box>
	)
}

export default function NursingOrderPage() {
	const { requestId } = useParams()
	const [search, setSearch] = useSearchParams()
	const navigate = useNavigate()
	// opened from My bookings (View details): no "My bookings" button, the patient is already there
	const location = useLocation()
	const fromBookings = !!(location.state as { fromBookings?: boolean } | null)?.fromBookings
	// Switching to a visit changes only the ?visit= part, so it must carry the router state along (it holds "came from My bookings"),
	// or the breadcrumb would fall back to the service page.
	const showVisit = (id: string) => setSearch({ visit: id }, { state: location.state })
	const care = useCareService()
	const { order, loading, error, reconnecting, reload } = useNursingOrder(requestId, {
		live: true,
		pollMs: 5000,
		pollWithSocketMs: 10000,
	})

	const [focusId, setFocusId] = useState<string | null>(search.get('visit'))
	const [cancelVisitsOpen, setCancelVisitsOpen] = useState(false)
	const [cancelAllOpen, setCancelAllOpen] = useState(false)
	const [moving, setMoving] = useState<OrderVisit | null>(null)
	// one day to cancel (from its card), and "cancel every open day" (the right column)
	const [cancelOne, setCancelOne] = useState<OrderVisit | null>(null)
	const [cancelEvery, setCancelEvery] = useState(false)
	const [movingAll, setMovingAll] = useState(false)
	const [busy, setBusy] = useState(false)
	const [review, setReview] = useState<NursingReview | null>(null)
	const [rateOpen, setRateOpen] = useState(false)
	const [rating, setRating] = useState(0)
	const [comment, setComment] = useState('')

	const status = String(order?.status ?? '').toUpperCase()
	const scheduled = isScheduled(order)
	const visits = order?.visits ?? []
	const focused = currentVisitOf(visits, focusId)
	const completed = visits.some((v) => isDoneStatus(v.status)) || status === 'COMPLETED'
	const policy = orderPolicyOf(order)

	// The rating of a completed visit, if the patient already gave one.
	useEffect(() => {
		if (!requestId || !completed) return
		let alive = true
		void (async () => {
			const r = await fetchReview(requestId)
			if (alive) setReview(r)
		})()
		return () => {
			alive = false
		}
	}, [requestId, completed])

	if (loading && !order) {
		return (
			<PatientPageShell>
				<AppSkeleton height={120} sx={{ borderRadius: '18px' }} />
				<AppSkeleton height={260} sx={{ borderRadius: '18px' }} />
			</PatientPageShell>
		)
	}

	if (!order) {
		return (
			<PatientPageShell maxWidth={720}>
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

	// Still searching (or nobody accepted): the live Finding-a-nurse view (timer, tip, search again, cancel) fills this same page.
	if (
		!scheduled &&
		(/^(SEARCHING|REQUESTED)$/.test(status) || (NO_MATCH_PATTERN.test(status) && !/CANCEL/.test(status)))
	)
		return <NursingMatchingPage />

	const serviceName =
		order.package?.name ?? order.serviceName ?? (order.services?.map((s) => s.name).join(', ') || care.sentence)
	const [statusLabel, statusTone] = statusOf(status, care.noun)
	const timeline = (focused?.timeline ?? order.timeline ?? fallbackTimeline(status)) as NonNullable<
		typeof order.timeline
	>
	const next = nextVisitId(visits)
	const openVisits = visits.filter(isOpenVisit)
	const legacy = order.visit_edits === false
	// the visits that can still be moved, earliest first: the first one's new day and time decide where all of them go
	const movableVisits = openVisits.filter((v) => v.can_reschedule)
	const movableByDay = [...movableVisits].sort((a, b) => a.date.localeCompare(b.date))
	const provider = order.assignedProvider ?? null
	const startCode = focused?.start_code ?? order.verificationOtp ?? null
	const completionCode = focused?.completion_code ?? order.completionPin ?? null
	const cancelled = /CANCEL|EXPIRED|FAILED/.test(status)
	// nothing more can happen: cancelled / expired, or (scheduled) every visit is done, cancelled, missed or without a nurse
	const ended = cancelled || (scheduled && visits.length > 0 && openVisits.length === 0)
	// finished one way or the other (done, cancelled, expired, missed): the ticket leads and the rest sits inside it under a divider
	const closed = completed || ended
	const patientName = order.patient?.name ?? order.patientName ?? ''
	const addressText = order.address?.street_address ?? ''
	const tip = tipOf(order)
	const totalWithTip = totalWithTipOf(order)
	const total = order.totals?.total ?? order.totalAmount ?? 0

	// ---- actions --------------------------------------------------------------------------------------------

	const run = async (action: () => Promise<void>, done: string) => {
		setBusy(true)
		try {
			await action()
			toast.success(done)
			// the action worked: a refresh that fails (a short network drop) must not look like the action failing
			void reload().catch(() => undefined)
			return true
		} catch (e) {
			toast.error(nursingErrorMessage(e))
			// the server may have refused because something changed: show what is true now
			void reload().catch(() => undefined)
			return false
		} finally {
			setBusy(false)
		}
	}

	const handleCancelVisits = async (ids: string[], reason: string) => {
		if (
			await run(
				() => cancelVisits(order.request_public_id, ids, reason),
				ids.length > 1 ? 'Visits cancelled' : 'Visit cancelled'
			)
		)
			setCancelVisitsOpen(false)
	}
	const handleCancelAll = async (reason: string) => {
		if (await run(() => cancelOrder(order.request_public_id, reason), 'Your booking was cancelled'))
			setCancelAllOpen(false)
	}
	const handleCancelOne = async (reason: string) => {
		if (!cancelOne) return
		if (
			await run(
				() => cancelVisits(order.request_public_id, [cancelOne.visit_public_id], reason),
				'Visit cancelled'
			)
		)
			setCancelOne(null)
	}
	const handleCancelEvery = async (reason: string) => {
		const ids = openVisits.filter((v) => v.can_cancel !== false).map((v) => v.visit_public_id)
		if (await run(() => cancelVisits(order.request_public_id, ids, reason), 'Your visits were cancelled'))
			setCancelEvery(false)
	}
	// Every movable visit gets its own new day (the earliest visit the earliest day) and all of them the one time. A visit moves only to a day
	// no other open visit of the order holds right then, so the moves are ordered: one whose target is held by a visit still to move waits.
	const handleMoveAll = async (days: string[], time: string) => {
		const sorted = [...movableByDay]
		if (days.length !== sorted.length) return
		const pending = sorted
			.map((v, i) => ({ v, to: days[i] }))
			.filter(({ v, to }) => !(v.date.slice(0, 10) === to && minutesOf(v.start_time) === minutesOf(time)))
		const held = new Map(openVisits.map((v) => [v.visit_public_id, v.date.slice(0, 10)]))
		let moved = 0
		setBusy(true)
		try {
			while (pending.length > 0) {
				const i = pending.findIndex(
					({ v, to }) => ![...held].some(([id, day]) => id !== v.visit_public_id && day === to)
				)
				if (i < 0)
					throw new Error(
						'These days overlap with your current visits in a way that cannot be moved in order. Pick other days.'
					)
				const { v, to } = pending[i]
				await rescheduleVisit(order.request_public_id, v.visit_public_id, to, time)
				held.set(v.visit_public_id, to)
				pending.splice(i, 1)
				moved += 1
			}
			toast.success('Your visits were moved')
			setMovingAll(false)
		} catch (e) {
			toast.error(
				moved > 0
					? `${plural(moved, 'visit was', 'visits were')} moved, the rest could not be. ${nursingErrorMessage(e)}`
					: nursingErrorMessage(e)
			)
			if (moved > 0) setMovingAll(false)
		} finally {
			setBusy(false)
			void reload().catch(() => undefined)
		}
	}
	const handleMove = async (date: string, time: string) => {
		if (!moving) return
		if (
			await run(() => rescheduleVisit(order.request_public_id, moving.visit_public_id, date, time), 'Visit moved')
		)
			setMoving(null)
	}

	const bookAgain = async () => {
		setBusy(true)
		try {
			const { ok, missing } = await restoreCartFromOrder(order, care.key)
			if (!ok) toast.info('Those services are not available now. Pick again.')
			else {
				nursingBooking.set({ mode: 'later' })
				if (missing > 0)
					toast.info(
						`${missing === 1 ? 'One service is' : `${missing} services are`} not available now, so it was left out.`
					)
			}
			navigate(ok ? carePath(care.key, 'schedule') : carePath(care.key, 'home'))
		} catch (e) {
			toast.error(nursingErrorMessage(e, 'We could not load the services. Please try again.'))
		} finally {
			setBusy(false)
		}
	}

	const sendRating = async () => {
		if (!rating) return
		setBusy(true)
		try {
			await submitReview(order.request_public_id, rating, comment)
			setReview({ id: 'new', rating, comment })
			setRateOpen(false)
			toast.success('Thanks for your feedback')
		} catch (e) {
			toast.error(nursingErrorMessage(e, 'We could not save your rating.'))
		} finally {
			setBusy(false)
		}
	}

	const canCancelInstant =
		!scheduled && !ended && !completed && !/IN_PROGRESS|ARRIVED|VERIFICATION|NO_SHOW/.test(status)
	const canCancelVisits = scheduled && !legacy && openVisits.some((v) => v.can_cancel !== false)
	const canCancelLegacy = scheduled && legacy && !ended && !completed

	const dialogs = (
		<>
			{cancelVisitsOpen ? (
				<NursingCancelVisitsDialog
					open
					visits={visits}
					policy={policy}
					busy={busy}
					onClose={() => setCancelVisitsOpen(false)}
					onConfirm={(ids, reason) => void handleCancelVisits(ids, reason)}
				/>
			) : null}
			{movingAll && movableByDay.length > 0 ? (
				<NursingRescheduleDialog
					open
					visit={movableByDay[0]}
					moveAll={movableByDay}
					visits={visits}
					policy={policy}
					busy={busy}
					onClose={() => setMovingAll(false)}
					onConfirm={() => undefined}
					onConfirmAll={(days, time) => void handleMoveAll(days, time)}
				/>
			) : null}
			{moving ? (
				<NursingRescheduleDialog
					open
					visit={moving}
					visits={visits}
					policy={policy}
					busy={busy}
					onClose={() => setMoving(null)}
					onConfirm={(date, time) => void handleMove(date, time)}
				/>
			) : null}
			<ReasonDialog
				open={!!cancelOne}
				title="Cancel this visit?"
				sub={
					cancelOne
						? `${dayLabel(cancelOne.date)} at ${timeLabel(cancelOne.start_time)} · your other visits stay.`
						: undefined
				}
				reasons={SEARCH_CANCEL_REASONS}
				okLabel="Cancel visit"
				danger
				busy={busy}
				onClose={() => setCancelOne(null)}
				onConfirm={(reason) => void handleCancelOne(reason)}
			/>
			<ReasonDialog
				open={cancelEvery}
				title="Cancel all visits?"
				sub="Every open visit of this booking is cancelled. Nothing is charged."
				reasons={SEARCH_CANCEL_REASONS}
				okLabel="Cancel all visits"
				danger
				busy={busy}
				onClose={() => setCancelEvery(false)}
				onConfirm={(reason) => void handleCancelEvery(reason)}
			/>
			<ReasonDialog
				open={cancelAllOpen}
				title="Cancel this booking?"
				sub="Nothing is charged."
				reasons={SEARCH_CANCEL_REASONS}
				okLabel="Cancel booking"
				danger
				busy={busy}
				onClose={() => setCancelAllOpen(false)}
				onConfirm={(reason) => void handleCancelAll(reason)}
			/>
			<DeskDialog
				icon={DESK_ICONS.homeCare}
				open={rateOpen}
				title={`Rate your ${care.noun}`}
				sub="Your feedback helps other patients."
				okLabel="Submit"
				busy={busy}
				okDisabled={!rating}
				onClose={() => setRateOpen(false)}
				onOk={() => void sendRating()}
			>
				<Stars value={rating} onChange={setRating} />
				<Box
					component="textarea"
					value={comment}
					onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setComment(e.target.value.slice(0, 1000))}
					placeholder="Tell us about the visit (optional)"
					rows={3}
					aria-label="Comment"
					sx={{
						width: '100%',
						boxSizing: 'border-box',
						p: '12px 14px',
						border: `1.5px solid ${DESK.lineStrong}`,
						borderRadius: '12px',
						fontFamily: 'inherit',
						fontSize: 14,
						resize: 'vertical',
						outline: 0,
						'&:focus': { borderColor: DESK.primary },
					}}
				/>
			</DeskDialog>
		</>
	)

	// One visit of a scheduled booking (design: booking confirmation.html, 6a / 6b / 6c): opened from the booked page or "View visit".
	if (scheduled && focused && search.get('visit')) {
		return (
			<>
				<NursingVisitDetail
					order={order}
					visit={focused}
					noun={care.noun}
					crumb={
						fromBookings
							? { section: 'My bookings', to: `${ROUTES.BOOKINGS}?category=ancillary` }
							: { section: care.title, to: carePath(care.key, 'home') }
					}
					timeline={timeline}
					etaMinutes={order.etaMinutes}
					onPickVisit={(id) => {
						setFocusId(id)
						showVisit(id)
					}}
				/>
				{dialogs}
			</>
		)
	}

	// An instant request a nurse accepted (design 5a): who is coming, the start code and the way the visit is going.
	const instantOn = !scheduled && !!provider && /^(ASSIGNED|NURSE_ASSIGNED|EN_ROUTE|ARRIVED)$/.test(status)
	if (instantOn && provider) {
		// An accepted instant order is shown on the same screen as one visit of a scheduled order (progress, details, nurse and start code, payment).
		const requestedAt = order.created_at ?? order.createdAt
		const visit = {
			visit_public_id: order.request_public_id,
			index: 1,
			date: '',
			start_time: '',
			end_time: '',
			status,
			start_code: startCode,
			completion_code: null,
			provider: {
				name: provider.name,
				phone: provider.phone ?? undefined,
				avatar_url: provider.avatar ?? undefined,
				experience_years: provider.experienceYears ?? undefined,
			},
		} as unknown as OrderVisit
		return (
			<>
				<NursingVisitDetail
					order={order}
					visit={visit}
					noun={care.noun}
					crumb={
						fromBookings
							? { section: 'My bookings', to: `${ROUTES.BOOKINGS}?category=ancillary` }
							: { section: care.title, to: carePath(care.key, 'home') }
					}
					timeline={timeline}
					etaMinutes={order.etaMinutes}
					instant={{
						requestedAt: requestedAt
							? new Date(requestedAt as string).toLocaleTimeString([], {
									hour: 'numeric',
									minute: '2-digit',
								})
							: 'Today',
						crumbPage: fromBookings ? 'View details' : 'Instant visit',
						lines: [
							{ label: 'Services', value: inr(total) },
							...(tip > 0 ? [{ label: `Tip for the ${care.noun}`, value: inr(tip) }] : []),
							{ label: 'Visit fee', value: 'Free', good: true },
						],
						total: inr(totalWithTip > 0 ? totalWithTip : total + tip),
					}}
				/>
				{dialogs}
			</>
		)
	}

	const nextVisit = focused ?? visits.find(isOpenVisit) ?? visits[0]
	const inProgress = /IN_PROGRESS|VERIFICATION/.test(status)
	const missed = visits.some((v) => isMissedStatus(v.status)) || status === 'NO_SHOW'
	const upcoming = scheduled && !ended && !completed && !inProgress
	// Reschedule / Cancel in the right column of an open scheduled order: the day is picked from the visits list (a single movable visit is opened at once)
	const sideEdits = upcoming && !legacy && movableVisits.length > 0
	const startMove = () => setMoving(movableVisits[0])
	const sentence = care.noun === 'nurse' ? 'nursing' : care.noun
	const hero: BookingConfirmedProps['hero'] = cancelled
		? {
				eyebrow: 'BOOKING CANCELLED',
				title: 'This booking was cancelled',
				sub: 'Nothing is charged. You can book again whenever you like.',
				tone: 'wait',
				icon: DESK_ICONS.close,
			}
		: missed
			? {
					eyebrow: 'VISIT MISSED',
					title: `The ${care.noun} could not meet you`,
					sub: 'Nothing is charged. Please keep your phone nearby for the next visit.',
					tone: 'wait',
					icon: DESK_ICONS.clock,
				}
			: completed
				? {
						eyebrow: 'VISIT COMPLETED',
						title: `Your ${sentence} visit is complete`,
						sub: 'Thank you. You can rate the visit or book the same care again.',
						tone: 'ok',
					}
				: inProgress
					? {
							eyebrow: 'IN PROGRESS',
							title: 'Your visit is in progress',
							sub: `Share the completion code with the ${care.noun} only when the visit is finished.`,
							tone: 'move',
						}
					: scheduled
						? {
								eyebrow: visits.length > 1 ? 'VISITS BOOKED' : 'VISIT BOOKED',
								title:
									visits.length > 1
										? `Your ${visits.length} ${sentence} visits are booked`
										: `Your ${sentence} visit is booked`,
								sub: nextVisit?.date
									? `Next: ${dayLabel(nextVisit.date)} at ${timeLabel(nextVisit.start_time)}. A ${care.noun} is assigned before each visit.`
									: `A ${care.noun} is assigned before each visit.`,
								tone: 'ok',
							}
						: {
								eyebrow: 'BOOKING',
								title: statusLabel,
								sub: 'Track your visit here.',
								tone: 'move',
							}
	const createdAt = order.created_at ?? order.createdAt
	const facts: ConfirmedFact[] =
		scheduled && nextVisit?.date
			? [
					{ label: 'When', value: timeLabel(nextVisit.start_time), sub: dayLabel(nextVisit.date), big: true },
					{ label: 'For', value: patientName || 'You' },
					{ label: 'Where', value: order.address?.label ?? 'Home', sub: addressText },
				]
			: [
					{
						label: 'Requested',
						value: createdAt
							? new Date(createdAt).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
							: 'Today',
						sub: createdAt ? commaDate(String(createdAt).slice(0, 10)) : undefined,
					},
					{ label: 'For', value: patientName || 'You' },
					{ label: 'Where', value: order.address?.label ?? 'Home', sub: addressText },
				]
	const ticketActions: ConfirmedAction[] = [
		...(completed && provider?.phone
			? [
					{
						label: `Call ${care.noun}`,
						icon: DESK_ICONS.phone,
						onClick: () => {
							window.location.href = `tel:${(provider.phone ?? '').replace(/[^+\d]/g, '')}`
						},
					},
				]
			: []),
		...(canCancelInstant || canCancelLegacy
			? [{ label: 'Cancel booking', icon: DESK_ICONS.close, danger: true, onClick: () => setCancelAllOpen(true) }]
			: []),
		// the right column has Cancel when it has Reschedule; this button is only the way to cancel when it does not
		...(canCancelVisits && !sideEdits
			? [
					{
						label: 'Cancel visits',
						icon: DESK_ICONS.close,
						danger: true,
						onClick: () => setCancelVisitsOpen(true),
					},
				]
			: []),
	]
	const steps: ConfirmedStep[] = upcoming
		? [
				{ title: `A ${care.noun} is assigned`, body: 'Before the visit you see their name, photo and rating.' },
				{ title: 'Share the start code', body: `Tell the ${care.noun} the code at the door to begin.` },
				{ title: 'Pay after the visit', body: 'By UPI or cash, once the visit is done.' },
			]
		: inProgress
			? [
					{ title: 'Visit in progress', body: 'Track the procedures below.' },
					{ title: 'Share the completion code', body: 'Only once the visit is finished.' },
					{ title: 'Pay after the visit', body: 'By UPI or cash, once the visit is done.' },
				]
			: []

	const topBlocks = (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
			{/* Book now: the provider and the codes */}
			{!scheduled && provider && !closed ? (
				<Box
					sx={{
						...BOOKING_CARD,
						p: '22px',
						display: 'flex',
						flexDirection: 'column',
						gap: '16px',
					}}
				>
					<Box component="b" sx={{ fontSize: 18 }}>
						Your {care.noun}
					</Box>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
						<Box
							component="span"
							sx={{
								width: 56,
								height: 56,
								borderRadius: '9999px',
								bgcolor: DESK.primarySoft,
								color: DESK.primary,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								fontWeight: 800,
								fontSize: 20,
								overflow: 'hidden',
								flexShrink: 0,
							}}
						>
							{provider.avatar ? (
								<Box
									component="img"
									src={provider.avatar}
									alt=""
									sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
								/>
							) : (
								provider.name.slice(0, 1)
							)}
						</Box>
						<Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
							<Box component="b" sx={{ fontSize: 17 }}>
								{provider.name}
							</Box>
							<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
								{[
									provider.qualifications || provider.specialization || provider.role,
									provider.experienceYears ? `${provider.experienceYears} yrs experience` : '',
									provider.rating ? `★ ${provider.rating}` : '',
									provider.totalVisits ? `${provider.totalVisits} visits` : '',
								]
									.filter(Boolean)
									.join(' · ')}
							</Box>
							{order.etaMinutes != null && /EN_ROUTE/.test(status) ? (
								<Box component="span" sx={{ fontSize: 13, color: DESK.primary, fontWeight: 800 }}>
									About {order.etaMinutes} min away
								</Box>
							) : null}
						</Box>
						{provider.phone ? (
							<Box sx={{ width: 150 }}>
								<DeskButton
									label={`Call ${care.noun}`}
									kind="secondary"
									icon={DESK_ICONS.phone}
									href={`tel:${provider.phone.replace(/[^+\d]/g, '')}`}
								/>
							</Box>
						) : null}
					</Box>
					{startCode || completionCode ? (
						<Box
							sx={{
								display: 'grid',
								gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
								gap: '12px',
							}}
						>
							{startCode && !completed ? (
								<Box
									sx={{
										p: '14px',
										borderRadius: '14px',
										bgcolor: DESK.primaryTint,
										display: 'flex',
										flexDirection: 'column',
										gap: '4px',
									}}
								>
									<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
										Start code · read it to the {care.noun} when they arrive
									</Box>
									<Box component="b" sx={{ fontSize: 28, letterSpacing: '0.2em' }}>
										{startCode}
									</Box>
								</Box>
							) : null}
							{completionCode && /IN_PROGRESS|VERIFICATION/.test(status) ? (
								<Box
									sx={{
										p: '14px',
										borderRadius: '14px',
										bgcolor: DESK.warningSoft,
										display: 'flex',
										flexDirection: 'column',
										gap: '4px',
									}}
								>
									<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
										Completion code · share it once the visit is done
									</Box>
									<Box component="b" sx={{ fontSize: 28, letterSpacing: '0.2em' }}>
										{completionCode}
									</Box>
								</Box>
							) : null}
						</Box>
					) : null}
				</Box>
			) : null}

			{/* tasks of the visit that is on */}
			{closed && focused?.tasks && focused.tasks.length > 0 ? (
				<Box
					sx={{
						borderTop: `1px solid ${DESK.cardLine}`,
						pt: '16px',
						display: 'flex',
						flexDirection: 'column',
						gap: '8px',
					}}
				>
					<Box component="b" sx={{ fontSize: 15 }}>
						Care checklist
					</Box>
					{focused.tasks.map((t) => (
						<Box
							key={t.label}
							sx={{
								display: 'flex',
								alignItems: 'center',
								gap: '8px',
								fontSize: 14,
								color: t.done ? DESK.ink : DESK.muted,
							}}
						>
							<Box component="span" sx={{ display: 'flex', color: t.done ? DESK.success : DESK.fainter }}>
								<DeskIcon d={DESK_ICONS.tick} size={15} strokeWidth={2.6} />
							</Box>
							{t.label}
						</Box>
					))}
				</Box>
			) : focused?.tasks && focused.tasks.length > 0 ? (
				<Box
					sx={{
						...BOOKING_CARD,
						p: '22px',
						display: 'flex',
						flexDirection: 'column',
						gap: '8px',
					}}
				>
					<Box component="b" sx={{ fontSize: 16 }}>
						Care checklist
					</Box>
					{focused.tasks.map((t) => (
						<Box
							key={t.label}
							sx={{
								display: 'flex',
								alignItems: 'center',
								gap: '8px',
								fontSize: 14,
								color: t.done ? DESK.ink : DESK.muted,
							}}
						>
							<Box component="span" sx={{ display: 'flex', color: t.done ? DESK.success : DESK.fainter }}>
								<DeskIcon d={DESK_ICONS.tick} size={15} strokeWidth={2.6} />
							</Box>
							{t.label}
						</Box>
					))}
				</Box>
			) : null}

			{/* Later: one card per visit */}
			{scheduled ? (
				<Box
					id="order-visits"
					sx={{
						...(closed
							? { borderTop: `1px solid ${DESK.cardLine}`, pt: '16px', mb: '4px' }
							: { ...BOOKING_CARD, p: '22px' }),
						display: 'flex',
						flexDirection: 'column',
						gap: '12px',
					}}
				>
					<Box sx={{ display: 'flex', alignItems: 'center' }}>
						<Box component="b" sx={{ fontSize: closed ? 15 : 18, flexGrow: 1 }}>
							{visits.length > 1 ? 'Your visits' : 'Your visit'}
						</Box>
						{closed ? null : (
							<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
								A {care.noun} is assigned{' '}
								{policy.assignLeadMinutes / 60 >= 1
									? `${policy.assignLeadMinutes / 60} hr`
									: `${policy.assignLeadMinutes} min`}{' '}
								before each visit
							</Box>
						)}
					</Box>
					{visits.map((v) => {
						const chip = visitChip(v, v.visit_public_id === next, care.noun)
						const isFocus = focused?.visit_public_id === v.visit_public_id
						const open = isOpenVisit(v)
						return (
							<Box
								key={v.visit_public_id}
								sx={{
									border: `1.5px solid ${isFocus ? DESK.primary : DESK.cardLine}`,
									borderRadius: '14px',
									p: '14px 16px',
									display: 'flex',
									alignItems: 'center',
									gap: '14px',
									opacity: isCancelledStatus(v.status) ? 0.7 : 1,
								}}
							>
								<Box
									component="span"
									sx={{
										width: 54,
										height: 58,
										borderRadius: '12px',
										bgcolor: DESK.page,
										display: 'flex',
										flexDirection: 'column',
										alignItems: 'center',
										justifyContent: 'center',
										flexShrink: 0,
									}}
								>
									<Box component="span" sx={{ fontSize: 11, fontWeight: 700, color: DESK.muted }}>
										{dowShort(v.date)}
									</Box>
									<Box component="b" sx={{ fontSize: 20, lineHeight: '22px' }}>
										{dayNum(v.date)}
									</Box>
									<Box component="span" sx={{ fontSize: 10, color: DESK.muted }}>
										{monShort(v.date)}
									</Box>
								</Box>
								<Box
									sx={{
										flexGrow: 1,
										minWidth: 0,
										display: 'flex',
										flexDirection: 'column',
										gap: '2px',
									}}
								>
									<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
										<Box component="b" sx={{ fontSize: 15 }}>
											{timeLabel(v.start_time)}
										</Box>
										<StatusPill label={chip.label} bg={chip.bg} fg={chip.fg} />
									</Box>
									<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
										{assignLine(v, policy.assignLeadMinutes, care.noun)}
									</Box>
								</Box>
								<Box
									sx={{
										display: 'flex',
										gap: '8px',
										flexShrink: 0,
										// the same width for every button, so the gaps between them are equal
										'& > div': { width: 116 },
										'& button, & a': { width: '100%' },
									}}
								>
									{open && v.can_reschedule && !legacy ? (
										<Box>
											<DeskButton
												label="Reschedule"
												kind="secondary"
												size="md"
												onClick={() => setMoving(v)}
											/>
										</Box>
									) : null}
									{open && visits.length > 1 && v.can_cancel !== false && !legacy ? (
										<Box>
											<DeskButton
												label="Cancel"
												kind="danger"
												size="md"
												onClick={() => setCancelOne(v)}
											/>
										</Box>
									) : null}
									<Box>
										<DeskButton
											label="View visit"
											kind="secondary"
											size="md"
											onClick={() => {
												setFocusId(v.visit_public_id)
												showVisit(v.visit_public_id)
											}}
										/>
									</Box>
								</Box>
							</Box>
						)
					})}
					{/* the code of the visit that is on */}
					{focused && (focused.start_code || focused.completion_code) && focused.provider ? (
						<Box
							sx={{
								display: 'grid',
								gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' },
								gap: '12px',
								mt: '4px',
							}}
						>
							{focused.start_code && !isDoneStatus(focused.status) ? (
								<Box
									sx={{
										p: '14px',
										borderRadius: '14px',
										bgcolor: DESK.primaryTint,
										display: 'flex',
										flexDirection: 'column',
										gap: '4px',
									}}
								>
									<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
										Start code · {focused.provider.name}
									</Box>
									<Box component="b" sx={{ fontSize: 26, letterSpacing: '0.2em' }}>
										{focused.start_code}
									</Box>
								</Box>
							) : null}
							{focused.completion_code && /IN_PROGRESS|VERIFICATION/.test(focused.status) ? (
								<Box
									sx={{
										p: '14px',
										borderRadius: '14px',
										bgcolor: DESK.warningSoft,
										display: 'flex',
										flexDirection: 'column',
										gap: '4px',
									}}
								>
									<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
										Completion code
									</Box>
									<Box component="b" sx={{ fontSize: 26, letterSpacing: '0.2em' }}>
										{focused.completion_code}
									</Box>
								</Box>
							) : null}
						</Box>
					) : null}
					{focused?.provider?.phone && !isDoneStatus(focused.status) && !isCancelledStatus(focused.status) ? (
						<Box sx={{ width: 180 }}>
							<DeskButton
								label={`Call ${focused.provider.name.split(' ')[0]}`}
								kind="secondary"
								size="md"
								icon={DESK_ICONS.phone}
								href={`tel:${focused.provider.phone.replace(/[^+\d]/g, '')}`}
							/>
						</Box>
					) : null}
				</Box>
			) : null}

			{visits.some((v) => isMissedStatus(v.status)) || status === 'NO_SHOW' ? (
				<Box
					role="status"
					sx={{
						p: '14px 16px',
						borderRadius: '14px',
						bgcolor: DESK.dangerSoft,
						color: DESK.danger,
						fontSize: 14,
						lineHeight: '20px',
						fontWeight: 600,
					}}
				>
					The {care.noun} reached your address but could not meet you, so this visit was marked missed.
					Nothing is charged. Please keep the phone you booked with nearby for your next visit.
				</Box>
			) : null}
		</Box>
	)

	return (
		<>
			{reconnecting ? (
				<Box
					role="status"
					sx={{
						p: '10px 14px',
						bgcolor: DESK.warningSoft,
						color: DESK.warning,
						fontSize: 13,
						fontWeight: 600,
						textAlign: 'center',
					}}
				>
					Reconnecting… we are having trouble reaching the server and will keep trying.
				</Box>
			) : null}
			<BookingConfirmed
				crumbs={{
					section: fromBookings ? 'My bookings' : care.title,
					to: fromBookings ? `${ROUTES.BOOKINGS}?category=ancillary` : carePath(care.key, 'home'),
					page: fromBookings ? 'View details' : serviceName,
				}}
				hero={hero}
				// the ticket first, then the nurse card and the care checklist under it
				top={undefined}
				afterTicket={closed ? undefined : topBlocks}
				ticket={{
					label: `${care.title} · ${scheduled ? 'Scheduled' : 'Instant'}`,
					icon: DESK_ICONS.homeCare,
					title: serviceName,
					sub: scheduled ? plural(visits.length, 'visit', 'visits') : 'Instant visit · Supplies included',
					chip: { label: statusLabel, tone: statusTone },
					facts,
					bookingId: orderCode(order.request_public_id),
					below: closed ? <Box sx={{ px: '24px', pb: '20px' }}>{topBlocks}</Box> : undefined,
					actions: ticketActions,
					note:
						upcoming && openVisits.length > 0 && !legacy
							? `Free cancellation up to ${policy.cancelCutoffMinutes / 60} hrs before each visit. A visit can be moved until a ${care.noun} is assigned.`
							: undefined,
				}}
				stepsTitle="What happens next"
				// once the visit has started (the code was entered) the patient has nothing left to prepare
				steps={inProgress ? [] : steps}
				payment={{
					lines: [
						...(scheduled && order.totals
							? [
									{
										label: `${inr(order.totals.per_visit)} × ${plural(order.totals.visits_count, 'visit', 'visits')}`,
										value: inr(order.totals.total),
									},
								]
							: [{ label: 'Services', value: inr(total) }]),
						...(tip > 0 ? [{ label: `Tip for the ${care.noun}`, value: inr(tip) }] : []),
						{ label: 'Visit fee', value: 'Free', good: true },
					],
					totalLabel: scheduled && visits.length > 1 ? 'To pay after the visits' : 'To pay after the visit',
					total: inr(totalWithTip > 0 ? totalWithTip : total + tip),
					note: cancelled
						? 'This booking is cancelled, so you will not be charged.'
						: 'Nothing is charged until after the visit.',
				}}
				actions={
					ended || completed
						? {
								primary: { label: 'Book again', onClick: () => void bookAgain(), loading: busy },
								secondary: fromBookings
									? undefined
									: {
											label: 'My bookings',
											onClick: () => navigate(`${ROUTES.BOOKINGS}?category=ancillary`, NO_BACK),
										},
							}
						: sideEdits
							? {
									primary: {
										label: visits.length > 1 ? 'Reschedule all visits' : 'Reschedule',
										onClick: visits.length > 1 ? () => setMovingAll(true) : startMove,
									},
									danger: canCancelVisits
										? visits.length > 1
											? { label: 'Cancel all visits', onClick: () => setCancelEvery(true) }
											: { label: 'Cancel', onClick: () => setCancelVisitsOpen(true) }
										: undefined,
								}
							: fromBookings
								? { primary: { label: 'Back to home', onClick: () => navigate(ROUTES.ROOT, NO_BACK) } }
								: {
										primary: {
											label: 'My bookings',
											onClick: () => navigate(`${ROUTES.BOOKINGS}?category=ancillary`, NO_BACK),
										},
										secondary: {
											label: 'Back to home',
											onClick: () => navigate(ROUTES.ROOT, NO_BACK),
										},
									}
				}
				aside={
					completed ? (
						<Box
							sx={{
								...BOOKING_CARD,
								p: '18px 20px',
								display: 'flex',
								flexDirection: 'column',
								gap: '8px',
							}}
						>
							{review ? (
								<>
									<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
										Your rating
									</Box>
									<Stars value={review.rating} />
									{review.comment ? (
										<Box component="span" sx={{ fontSize: 13, color: DESK.inkSoft }}>
											{review.comment}
										</Box>
									) : null}
								</>
							) : (
								<DeskButton
									label={`Rate your ${care.noun}`}
									kind="primary"
									onClick={() => setRateOpen(true)}
								/>
							)}
						</Box>
					) : null
				}
			/>
			{dialogs}
		</>
	)
}
