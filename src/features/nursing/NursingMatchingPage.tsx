// src/features/nursing/NursingMatchingPage.tsx
//
// "Finding a nurse near you" (Book now), the native app's ServiceMatchingPage: a dark hero with a searching ring and the time since the nurses were
// last asked, the request summary, the TIP card (+₹20 / +₹30 / +₹50 or another amount, up to ₹100 in all, raise-only; a raise asks the nurses again,
// those who declined too), and what happens next. When a nurse accepts (socket push or the status poll) the page moves to the order page, which
// then tracks the visit. If nobody accepts in 5 minutes it says nothing is charged and offers Search again or Schedule instead; the patient can
// cancel the request with a reason at any time.
import { Box, LinearProgress } from '@mui/material'
import { useEffect, useRef, useState } from 'react'
import { Navigate, useLocation, useNavigate, useParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import DeskButton from '../../components/common/Button/DeskButton'
import BookingConfirmed from '../../components/common/BookingConfirmed/BookingConfirmed'
import ReasonDialog from '../../components/common/Modal/ReasonDialog'
import { ROUTES } from '../../constants/routes'
import { DESK, DESK_ICONS } from '../../styles/deskTokens'
import { inr } from '../booking/bookingFormat'
import { BOOKING_CARD } from '../booking/bookingStyles'
import { NO_ACCEPT_SECONDS, POPULAR_TIP, SEARCH_CANCEL_REASONS, TIP_MAX, TIP_OPTIONS } from './nursingConstants'
import { nursingBooking } from './nursingBookingStore'
import { restoreCartFromOrder } from './nursingRebook'
import {
	ASSIGNED_STATUSES,
	NO_MATCH_PATTERN,
	cancelOrder,
	nursingErrorCode,
	nursingErrorMessage,
	searchAgain,
	setTip,
	tipOf,
	totalWithTipOf,
} from './nursingService'
import { useNursingOrder } from './useNursingOrder'
import { carePath } from './careServices'
import { useCareService } from './useCareService'

const elapsedLabel = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

export default function NursingMatchingPage() {
	const { requestId } = useParams()
	const navigate = useNavigate()
	// opened from My bookings: the breadcrumb says My bookings, not the nursing service
	const fromBookings = !!(useLocation().state as { fromBookings?: boolean } | null)?.fromBookings
	const care = useCareService()
	const { order, loading, error, reconnecting, heardAt } = useNursingOrder(requestId, {
		live: true,
		pollMs: 2000,
		pollWithSocketMs: 6000,
		stopWhenDone: false,
	})

	const [now, setNow] = useState(() => Date.now())
	const [mountMs] = useState(() => Date.now())
	const [clock, setClock] = useState<{ searching: number; sinceLast: number; at: number } | null>(null)
	const roundResetAt = useRef(0)
	const [tip, setTipState] = useState(0)
	const [pendingTip, setPendingTip] = useState(0)
	const [customOpen, setCustomOpen] = useState(false)
	const [customText, setCustomText] = useState('')
	const [tipBusy, setTipBusy] = useState(false)
	const [searchingAgain, setSearchingAgain] = useState(false)
	const [cancelOpen, setCancelOpen] = useState(false)
	const [busy, setBusy] = useState(false)
	const navigated = useRef(false)

	useEffect(() => {
		const id = setInterval(() => setNow(Date.now()), 1000)
		return () => clearInterval(id)
	}, [])

	// What the server says about the waiting time (searching_seconds since the request was made; since_last_search_seconds since the nurses were
	// last asked), and when this page heard it: the page counts on from there, so the time is right after a reload.
	useEffect(() => {
		if (!order || heardAt < roundResetAt.current) return
		const searching = order.searching_seconds
		const sinceLast = order.since_last_search_seconds
		if (typeof searching === 'number' && typeof sinceLast === 'number')
			setClock({ searching, sinceLast, at: heardAt })
		setTipState(tipOf(order))
	}, [order, heardAt])

	const status = String(order?.status ?? '').toUpperCase()
	const assigned = ASSIGNED_STATUSES.has(status)
	const endedByServer = NO_MATCH_PATTERN.test(status) || /CANCELLED/.test(status)

	// A nurse accepted: the order page tracks the visit from here.
	useEffect(() => {
		if (!assigned || !requestId || navigated.current) return
		navigated.current = true
		const id = setTimeout(() => navigate(carePath(care.key, 'order', requestId), { replace: true }), 400)
		return () => clearTimeout(id)
	}, [assigned, requestId, navigate, care.key])

	if (!requestId) return <Navigate to={carePath(care.key, 'home')} replace />

	const sinceHeard = clock ? Math.max(0, Math.floor((now - clock.at) / 1000)) : 0
	const searchingSeconds = clock ? clock.searching + sinceHeard : Math.max(0, Math.floor((now - mountMs) / 1000))
	const waited = clock ? clock.sinceLast + sinceHeard : searchingSeconds
	const noOneAccepted = !assigned && (endedByServer || waited >= NO_ACCEPT_SECONDS)
	const canSearchAgain = !endedByServer && !assigned

	// The nurses were just asked: a new round starts now, the waiting time carries on.
	const startNewRound = () => {
		roundResetAt.current = Date.now()
		setClock({ searching: searchingSeconds, sinceLast: 0, at: Date.now() })
	}

	const serviceName =
		order?.package?.name ?? order?.serviceName ?? order?.services?.map((s) => s.name).join(', ') ?? care.sentence
	const patientName = order?.patientName ?? order?.patient?.name ?? 'You'
	const addressText = order?.address?.street_address ?? ''
	const baseTotal = order?.totalAmount ?? order?.totals?.total ?? null
	const serverTotal = totalWithTipOf(order)

	const handleSearchAgain = async () => {
		if (searchingAgain || !canSearchAgain) return
		setSearchingAgain(true)
		try {
			const res = await searchAgain(requestId)
			if (res.notified > 0) {
				startNewRound()
				toast.success(res.message || `Asked nearby ${care.nouns} again`)
			} else {
				toast.info(res.message || `No ${care.nouns} are available near you right now`)
			}
		} catch (e) {
			const code = nursingErrorCode(e)
			if (code === 'ALREADY_ASSIGNED') toast.info(`A ${care.noun} has just accepted`)
			else toast.error(nursingErrorMessage(e, "Couldn't search again"))
		} finally {
			setSearchingAgain(false)
		}
	}

	const confirmTip = async () => {
		if (!pendingTip || tipBusy) return
		setTipBusy(true)
		try {
			await setTip(requestId, pendingTip)
			setTipState(pendingTip)
			setPendingTip(0)
			setCustomOpen(false)
			setCustomText('')
			// the nurses are asked again with the tip (also the ones who declined): a new 5 minutes
			startNewRound()
		} catch (e) {
			toast.error(
				nursingErrorMessage(
					e,
					`Couldn't add the tip. It may be too late: a ${care.noun} may have accepted already.`
				)
			)
		} finally {
			setTipBusy(false)
		}
	}

	const pickTip = (add: number) => setPendingTip(add > 0 && tip + add <= TIP_MAX ? tip + add : 0)

	const handleCancel = async (reason: string) => {
		setBusy(true)
		try {
			await cancelOrder(requestId, reason)
			setCancelOpen(false)
			toast.success('Your request was cancelled')
			navigate(carePath(care.key, 'home'), { replace: true })
		} catch (e) {
			toast.error(nursingErrorMessage(e, 'Could not cancel the request. Please try again.'))
		} finally {
			setBusy(false)
		}
	}

	// Stop the instant request (best effort), then go to the scheduling step with the same services.
	const handleScheduleInstead = async () => {
		if (!order) return
		setBusy(true)
		try {
			if (!endedByServer) await cancelOrder(requestId, 'Scheduling instead')
		} catch {
			// already closed on the server, or it will expire on its own: scheduling must not be blocked
		}
		try {
			const { ok, missing } = await restoreCartFromOrder(order, care.key)
			if (!ok) {
				toast.info('Please pick the services again.')
				navigate(carePath(care.key, 'home'), { replace: true })
				return
			}
			if (missing > 0)
				toast.info(
					`${missing === 1 ? 'One service is' : `${missing} services are`} not available now, so it was left out.`
				)
			nursingBooking.set({ mode: 'later' })
			navigate(carePath(care.key, 'schedule'), { replace: true })
		} catch {
			// the request is already stopped: the catalogue could not be read, so the patient picks the services again
			toast.info('We could not load the services. Please pick them again.')
			navigate(carePath(care.key, 'home'), { replace: true })
		} finally {
			setBusy(false)
		}
	}

	const canRaise = tip < TIP_MAX
	const customValue = Number(customText) || 0
	const customTooHigh = customValue + tip > TIP_MAX

	const tipChip = (on: boolean, disabled = false) =>
		({
			height: 44,
			px: '16px',
			borderRadius: '12px',
			border: `1.5px solid ${on ? DESK.primary : DESK.lineStrong}`,
			bgcolor: on ? DESK.primary : DESK.raised,
			color: on ? '#FFFFFF' : DESK.ink,
			fontFamily: 'inherit',
			fontSize: 14,
			fontWeight: 800,
			cursor: disabled ? 'not-allowed' : 'pointer',
			opacity: disabled ? 0.45 : 1,
		}) as const

	// The tip card inside the ticket: raise-only, a raise asks the nearby nurses again (also the ones who declined).
	const tipsBlock =
		!assigned && !endedByServer ? (
			<Box
				sx={{
					m: '0 24px 22px',
					p: '18px 20px',
					borderRadius: '14px',
					bgcolor: DESK.page,
					display: 'flex',
					flexDirection: 'column',
					gap: '12px',
				}}
			>
				<Box sx={{ display: 'flex', alignItems: 'baseline', gap: '10px' }}>
					<Box component="b" sx={{ fontSize: 16, flexGrow: 1 }}>
						{noOneAccepted ? 'Add a tip to get matched faster' : `Add a tip to get a ${care.noun} faster`}
					</Box>
					{tip > 0 ? (
						<Box component="span" sx={{ fontSize: 13, color: DESK.success, fontWeight: 800 }}>
							Tip added: {inr(tip)}
						</Box>
					) : null}
				</Box>
				<Box component="span" sx={{ fontSize: 13, lineHeight: '19px', color: DESK.muted }}>
					The whole tip goes to the {care.noun}. {care.nouns.charAt(0).toUpperCase()}
					{care.nouns.slice(1)} who declined are asked again with your tip. It can be {inr(TIP_MAX)} at most
					and cannot be lowered.
				</Box>
				{canRaise ? (
					<>
						<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
							{TIP_OPTIONS.map((v) => {
								const tooHigh = tip + v > TIP_MAX
								const on = pendingTip === tip + v && !customOpen
								return (
									<Box
										key={v}
										component="button"
										type="button"
										disabled={tooHigh}
										aria-pressed={on}
										onClick={() => {
											setCustomOpen(false)
											pickTip(v)
										}}
										sx={tipChip(on, tooHigh)}
									>
										+{inr(v)}
										{v === POPULAR_TIP ? (
											<Box
												component="span"
												sx={{ ml: '6px', fontSize: 11, color: on ? DESK.mint : DESK.sand }}
											>
												Popular
											</Box>
										) : null}
									</Box>
								)
							})}
							<Box
								component="button"
								type="button"
								aria-pressed={customOpen}
								onClick={() => {
									setCustomOpen(true)
									setPendingTip(0)
								}}
								sx={tipChip(customOpen)}
							>
								Other amount
							</Box>
						</Box>
						{customOpen ? (
							<Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
								<Box
									component="input"
									type="text"
									inputMode="numeric"
									value={customText}
									placeholder="Extra amount in ₹"
									aria-label="Extra tip amount"
									onChange={(e: React.ChangeEvent<HTMLInputElement>) => {
										const digits = e.target.value.replace(/\D/g, '').slice(0, 3)
										setCustomText(digits)
										const add = Number(digits) || 0
										setPendingTip(add > 0 && tip + add <= TIP_MAX ? tip + add : 0)
									}}
									sx={{
										width: 180,
										height: 44,
										px: '14px',
										border: `1.5px solid ${DESK.lineStrong}`,
										borderRadius: '12px',
										fontFamily: 'inherit',
										fontSize: 14,
										outline: 0,
										'&:focus': { borderColor: DESK.primary },
									}}
								/>
								{customTooHigh ? (
									<Box component="span" sx={{ fontSize: 13, color: DESK.danger }}>
										The tip can be {inr(TIP_MAX)} at most.
									</Box>
								) : null}
							</Box>
						) : null}
						{pendingTip > tip ? (
							<Box sx={{ width: 260 }}>
								<DeskButton
									label={`Add ${inr(pendingTip - tip)} tip`}
									kind="primary"
									onClick={() => void confirmTip()}
									loading={tipBusy}
								/>
							</Box>
						) : null}
					</>
				) : (
					<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
						That is the largest tip ({inr(TIP_MAX)}).
					</Box>
				)}
			</Box>
		) : null

	// "Searching": the nurses being asked and the time so far (design 5). Not shown once nobody accepted (design 5b).
	const searchCard =
		!assigned && !noOneAccepted ? (
			<Box
				component="section"
				aria-label="Search progress"
				sx={{ ...BOOKING_CARD, p: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}
			>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
					<Box sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '4px' }}>
						<Box component="b" sx={{ fontSize: 18, lineHeight: '24px' }}>
							{order?.asked_count
								? `Asking ${order.asked_count} verified ${care.nouns} nearby`
								: `Asking verified ${care.nouns} nearby`}
						</Box>
						<Box component="span" sx={{ fontSize: 14, lineHeight: '20px', color: DESK.muted }}>
							The first to accept is assigned. Most requests are accepted in under 2 minutes.
						</Box>
					</Box>
					<Box
						component="span"
						sx={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}
					>
						<Box
							component="span"
							sx={{
								fontSize: 12,
								fontWeight: 800,
								letterSpacing: '0.06em',
								textTransform: 'uppercase',
								color: DESK.muted,
							}}
						>
							Searching
						</Box>
						<Box
							component="b"
							sx={{ fontSize: 24, lineHeight: '30px', fontVariantNumeric: 'tabular-nums' }}
						>
							{elapsedLabel(Math.floor(waited))}
						</Box>
					</Box>
				</Box>
				<LinearProgress
					aria-label={`Looking for a ${care.noun}`}
					sx={{
						height: 6,
						borderRadius: '9999px',
						bgcolor: DESK.primarySoft,
						'& .MuiLinearProgress-bar': { bgcolor: DESK.primary, borderRadius: '9999px' },
					}}
				/>
			</Box>
		) : null

	const tipTotal = serverTotal > 0 ? serverTotal : baseTotal != null ? baseTotal + tip : 0
	const state: 'search' | 'none' | 'ended' = endedByServer ? 'ended' : noOneAccepted ? 'none' : 'search'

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
			{error && !order && !loading ? (
				<Box
					role="alert"
					sx={{
						m: '16px auto',
						maxWidth: 1120,
						...BOOKING_CARD,
						p: '18px',
						color: DESK.danger,
						fontSize: 14,
					}}
				>
					{error}
				</Box>
			) : null}
			<BookingConfirmed
				crumbs={{
					section: fromBookings ? 'My bookings' : care.title,
					to: fromBookings ? `${ROUTES.BOOKINGS}?category=ancillary` : carePath(care.key, 'home'),
					page: fromBookings
						? 'View details'
						: state === 'search'
							? `Finding a ${care.noun}`
							: 'Instant visit',
				}}
				hero={
					state === 'search'
						? {
								eyebrow: 'REQUEST SENT',
								title: `Finding a ${care.noun} near you`,
								sub: `You can leave this page. We’ll notify you as soon as a ${care.noun} accepts and share their name, photo and start code.`,
								tone: 'move',
								icon: DESK_ICONS.search,
							}
						: {
								eyebrow: state === 'ended' ? 'REQUEST ENDED' : `NO ${care.noun.toUpperCase()} YET`,
								title: `No ${care.noun} has accepted yet`,
								sub:
									state === 'ended'
										? `No ${care.noun} was available this time. Nothing is charged.`
										: 'Nothing is charged. Search again, add a tip, or schedule a visit for later.',
								tone: 'wait',
								icon: DESK_ICONS.clock,
							}
				}
				top={searchCard}
				ticket={{
					label: `${care.title} request`,
					icon: DESK_ICONS.homeCare,
					title: serviceName,
					sub: `Instant visit · Supplies included`,
					chip:
						state === 'search'
							? { label: 'Searching', tone: 'move' }
							: { label: 'Not matched', tone: 'wait' },
					facts: [
						{
							label: 'Requested',
							value: 'Just now',
							sub:
								state === 'search'
									? `Arrival in ~15 min once accepted`
									: `Searched for ${Math.max(1, Math.round(searchingSeconds / 60))} min`,
						},
						{ label: 'For', value: patientName },
						{ label: 'Where', value: order?.address?.label ?? 'Home', sub: addressText },
					],
					bookingId: order
						? `KH-${order.request_public_id
								.replace(/[^a-z0-9]/gi, '')
								.slice(0, 8)
								.toUpperCase()}`
						: '—',
					actions:
						state === 'ended' || state === 'none'
							? []
							: [
									{
										label: 'Cancel request',
										icon: DESK_ICONS.close,
										danger: true,
										onClick: () => setCancelOpen(true),
									},
								],
					note: state === 'search' ? 'Free to cancel until a nurse accepts' : undefined,
					extra: tipsBlock,
				}}
				stepsTitle={state === 'search' ? 'What happens next' : 'What you can do'}
				steps={
					state === 'search'
						? [
								{
									title: `A ${care.noun} accepts`,
									body: `A verified ${care.noun} nearby accepts your request.`,
								},
								{
									title: 'See who’s coming',
									body: 'Their name, photo, live location and your start code appear here.',
								},
								{
									title: 'Pay after the visit',
									body: `Share the start code at the door, then pay by UPI or cash.`,
								},
							]
						: [
								{
									title: 'Search again',
									body: `We ask nearby ${care.nouns} once more, for up to 5 minutes.`,
								},
								{
									title: 'Add a tip',
									body: `${care.nouns.charAt(0).toUpperCase()}${care.nouns.slice(1)} who declined are asked again with your tip.`,
								},
								{
									title: 'Schedule for later',
									body: `Pick a day and time. A ${care.noun} is assigned 1 hr before.`,
								},
							]
				}
				payment={{
					lines: [
						{ label: 'Services', value: baseTotal != null ? inr(baseTotal) : '—' },
						...(tip > 0 ? [{ label: `Tip for the ${care.noun}`, value: inr(tip) }] : []),
						{ label: 'Visit fee', value: 'Free', good: true },
					],
					totalLabel: 'To pay after the visit',
					total: tipTotal > 0 ? inr(tipTotal) : '—',
					note:
						state === 'search'
							? 'Nothing is charged now. Pay after the visit.'
							: 'Nothing has been charged.',
				}}
				actions={
					state === 'search'
						? {
								primary: { label: 'Back to home', onClick: () => navigate(ROUTES.ROOT) },
								note: 'If no one accepts in 5 minutes, we’ll let you know. Nothing is charged.',
							}
						: {
								primary:
									state === 'ended'
										? {
												label: `Back to ${care.sentence.toLowerCase()}`,
												onClick: () => navigate(carePath(care.key, 'home')),
											}
										: {
												label:
													pendingTip > tip
														? `Search again · +${inr(pendingTip - tip)} tip`
														: 'Search again',
												onClick: () => void handleSearchAgain(),
												loading: searchingAgain,
											},
								secondary: {
									label: 'Schedule a visit instead',
									onClick: () => void handleScheduleInstead(),
								},
								stacked: true,
								danger:
									state === 'none' ? { label: 'Cancel request', onClick: () => setCancelOpen(true) } : undefined,
							}
				}
			/>
			<ReasonDialog
				open={cancelOpen}
				title="Cancel this request?"
				sub="Nothing is charged."
				reasons={SEARCH_CANCEL_REASONS}
				reasonLabel="Why are you cancelling?"
				okLabel="Cancel request"
				cancelLabel="Keep searching"
				danger
				busy={busy}
				onClose={() => setCancelOpen(false)}
				onConfirm={(reason) => void handleCancel(reason)}
			/>
		</>
	)
}
