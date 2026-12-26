// src/features/nursing/components/NursingVisitsView.tsx
//
// The recurring-visits screens (design: booking confirmation.html, DeskNurseVisits, view = booked / visit / start / live). Two exports share the
// confirmation layout (hero band, ticket cards, "how each visit works", Payment, help):
//   - NursingVisitsBooked: "Your visits are booked", the list of visits with who comes, Reschedule and View visit;
//   - NursingVisitDetail: ONE visit. Waiting (nurse assigned 1 hr before), nurse on the way (start code, arrival), in progress (completion code,
//     what is being done). The stage and the codes come from the server's visit; nothing is made up here.
// The pages pass the order and the handlers; this file only draws.
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import {
	ConfirmedHelp,
	ConfirmedHero,
	ConfirmedPayment,
	ConfirmedSteps,
} from '../../../components/common/BookingConfirmed/BookingConfirmed'
import type { ConfirmedLine, ConfirmedStep } from '../../../components/common/BookingConfirmed/BookingConfirmed'
import DeskButton from '../../../components/common/Button/DeskButton'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import PatientPageShell from '../../../components/layout/PatientPageShell'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { dayNum, dowShort, inr, monShort, plural, timeLabel } from '../../booking/bookingFormat'
import { BOOKING_CARD } from '../../booking/bookingStyles'
import type { NursingOrder, OrderVisit, StatusTimeline } from '../nursingService'
import { dayLabel, leadText } from '../nursingTime'
import { assignLine, isCancelledStatus, isDoneStatus, orderPolicyOf, visitChip } from '../nursingVisit'

const CAPS = {
	fontSize: 12,
	lineHeight: '16px',
	fontWeight: 800,
	letterSpacing: '0.06em',
	textTransform: 'uppercase',
	color: DESK.muted,
} as const

const outlineBtn = (color: string = DESK.ink, accent = false) =>
	({
		height: 40,
		px: '14px',
		borderRadius: '10px',
		border: `1px solid ${accent ? DESK.primary : DESK.lineStrong}`,
		bgcolor: DESK.raised,
		color: accent ? DESK.primary : color,
		fontFamily: 'inherit',
		fontSize: 14,
		fontWeight: 700,
		display: 'inline-flex',
		alignItems: 'center',
		cursor: 'pointer',
		whiteSpace: 'nowrap',
		'&:hover': { bgcolor: DESK.page },
		'&:disabled': { color: DESK.fainter, cursor: 'default' },
	}) as const

const sectionTitleSx = { fontSize: 17, fontWeight: 800 } as const

/** The title of the booked service: the package, else the procedures. */
const serviceNameOf = (order: NursingOrder, fallback: string) =>
	order.package?.name ?? order.serviceName ?? (order.services?.map((s) => s.name).join(', ') || fallback)

const refOf = (id: string) =>
	`KH-${id
		.replace(/[^a-z0-9]/gi, '')
		.slice(0, 8)
		.toUpperCase()}`

/** A fact in the "Booking summary" / "Visit details" card of the right column. */
function SummaryCard({
	title,
	facts,
	columns = 1,
}: {
	title: string
	facts: { k: string; v: string; s?: string }[]
	/** 2 = the facts sit in two columns (a card in the wide column). */
	columns?: 1 | 2
}) {
	return (
		<Box
			component="section"
			sx={{ ...BOOKING_CARD, p: '20px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}
		>
			<Box component="b" sx={sectionTitleSx}>
				{title}
			</Box>
			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: columns === 2 ? { xs: '1fr', sm: '1fr 1fr' } : '1fr',
					columnGap: '24px',
					rowGap: '14px',
				}}
			>
				{facts.map((f) => (
					<Box key={f.k} sx={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
						<Box component="span" sx={CAPS}>
							{f.k}
						</Box>
						<Box component="b" sx={{ fontSize: 15, lineHeight: '21px' }}>
							{f.v}
						</Box>
						{f.s ? (
							<Box component="span" sx={{ fontSize: 13, lineHeight: '18px', color: DESK.muted }}>
								{f.s}
							</Box>
						) : null}
					</Box>
				))}
			</Box>
		</Box>
	)
}

interface CommonProps {
	order: NursingOrder
	/** "nurse", "physiotherapist": the word the page uses for who comes. */
	noun: string
	/** The home-care service's name for the breadcrumb ("Care at home"). */
	crumb: { section: string; to: string }
}

/** The four-digit code boxes. */
function CodeBoxes({ code, size = 52 }: { code: string; size?: number }) {
	return (
		<Box sx={{ display: 'flex', justifyContent: 'center', gap: '10px' }}>
			{code.split('').map((c, i) => (
				<Box
					key={i}
					component="span"
					sx={{
						width: size,
						height: size + 8,
						borderRadius: '12px',
						bgcolor: DESK.raised,
						border: `1.5px solid ${DESK.primary}`,
						fontSize: 28,
						fontWeight: 800,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
					}}
				>
					{c}
				</Box>
			))}
		</Box>
	)
}

// ----------------------------------------------------------------------------------------------------------------------------------------------
// view = booked
// ----------------------------------------------------------------------------------------------------------------------------------------------

export interface NursingVisitsBookedProps extends CommonProps {
	onViewVisit: (visit: OrderVisit) => void
	onAddAllToCalendar: () => void
	onViewBooking: () => void
	onBackHome: () => void
}

export function NursingVisitsBooked({
	order,
	noun,
	crumb,
	onViewVisit,
	onAddAllToCalendar,
	onViewBooking,
	onBackHome,
}: NursingVisitsBookedProps) {
	const visits = order.visits ?? []
	const policy = orderPolicyOf(order)
	const perVisit = order.totals?.per_visit ?? 0
	const total = order.totals?.total ?? perVisit * visits.length
	const lead = leadText(policy.assignLeadMinutes)
	const name = serviceNameOf(order, 'Home care')
	const firstOpen = visits.find((v) => !isCancelledStatus(v.status) && !isDoneStatus(v.status)) ?? visits[0]
	const patient = order.patient?.name ?? order.patientName ?? ''
	const relation = order.patient?.relation ?? order.patientRelationship ?? ''
	const address = order.address?.street_address ?? ''
	const lines: ConfirmedLine[] = [
		{ label: 'Per visit', value: inr(perVisit) },
		{ label: plural(visits.length, 'visit', 'visits'), value: inr(total) },
		{ label: 'Visit fee', value: 'Free', good: true },
	]
	const steps: ConfirmedStep[] = [
		{ title: `${lead} before · ${noun} assigned`, body: `You get their name, photo and the start code.` },
		{ title: 'At your door · start code', body: `Share it only once the ${noun} has arrived.` },
		{ title: 'When done · completion code', body: 'Share it to mark that visit complete, then pay.' },
	]
	return (
		<PatientPageShell
			maxWidth={1120}
			hero={
				<ConfirmedHero
					crumbs={{ ...crumb, page: 'Visits booked' }}
					hero={{
						eyebrow: `${plural(visits.length, 'VISIT', 'VISITS')} BOOKED · ${refOf(order.request_public_id)}`,
						title: visits.length > 1 ? 'Your visits are booked' : 'Your visit is booked',
						sub: `Each visit gets its own ${noun}, assigned ${lead} before it starts. We’ll send their name, photo and start code for that visit.`,
						tone: 'ok',
						sentNote: 'Details sent by SMS and to your email',
					}}
				/>
			}
		>
			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 360px' },
					gap: '28px',
					alignItems: 'start',
				}}
			>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
					<Box component="section" aria-label="Your visits" sx={BOOKING_CARD}>
						<Box
							sx={{
								p: '18px 24px',
								borderBottom: `1px solid ${DESK.lineSoft}`,
								display: 'flex',
								alignItems: 'center',
								gap: '14px',
							}}
						>
							<Box
								component="span"
								aria-hidden="true"
								sx={{
									width: 48,
									height: 48,
									borderRadius: '14px',
									bgcolor: DESK.primarySoft,
									color: DESK.primary,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									flexShrink: 0,
								}}
							>
								<DeskIcon d={DESK_ICONS.homeCare} size={22} />
							</Box>
							<Box
								sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' }}
							>
								<Box component="b" sx={{ fontSize: 18 }}>
									{name}
								</Box>
								<Box component="span" sx={{ fontSize: 14, color: DESK.muted }}>
									{plural(visits.length, 'visit', 'visits')} · Supplies included
								</Box>
							</Box>
							<Box
								component="span"
								sx={{
									height: 28,
									px: '12px',
									borderRadius: '8px',
									bgcolor: DESK.infoSoft,
									color: DESK.info,
									fontSize: 13,
									fontWeight: 800,
									display: { xs: 'none', sm: 'flex' },
									alignItems: 'center',
								}}
							>
								{`${noun.charAt(0).toUpperCase()}${noun.slice(1)} assigned ${lead} before each`}
							</Box>
						</Box>
						{visits.map((v, i) => {
							const isNext = firstOpen?.visit_public_id === v.visit_public_id
							const chip = visitChip(v, isNext, noun)
							return (
								<Box
									key={v.visit_public_id}
									sx={{
										p: '16px 24px',
										borderTop: i ? `1px solid ${DESK.lineSoft}` : 0,
										display: 'flex',
										alignItems: 'center',
										gap: '16px',
									}}
								>
									<Box
										component="span"
										sx={{
											flexShrink: 0,
											width: 56,
											height: 60,
											borderRadius: '12px',
											bgcolor: isNext ? DESK.primary : DESK.primarySoft,
											color: isNext ? '#FFFFFF' : DESK.ink,
											display: 'flex',
											flexDirection: 'column',
											alignItems: 'center',
											justifyContent: 'center',
										}}
									>
										<Box
											component="span"
											sx={{
												fontSize: 11,
												lineHeight: '14px',
												fontWeight: 800,
												letterSpacing: '0.04em',
												opacity: 0.85,
											}}
										>
											{dowShort(v.date).toUpperCase()}
										</Box>
										<Box component="b" sx={{ fontSize: 22, lineHeight: '26px' }}>
											{dayNum(v.date)}
										</Box>
										<Box
											component="span"
											sx={{ fontSize: 10, lineHeight: '12px', fontWeight: 700, opacity: 0.85 }}
										>
											{monShort(v.date).toUpperCase()}
										</Box>
									</Box>
									<Box
										sx={{
											flexGrow: 1,
											minWidth: 0,
											display: 'flex',
											flexDirection: 'column',
											gap: '3px',
										}}
									>
										<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
											<Box component="span" sx={CAPS}>
												Visit {v.index ?? i + 1} of {visits.length}
											</Box>
											<Box
												component="span"
												sx={{
													height: 20,
													px: '8px',
													borderRadius: '6px',
													bgcolor: chip.bg,
													color: chip.fg,
													fontSize: 11,
													fontWeight: 800,
													display: 'flex',
													alignItems: 'center',
												}}
											>
												{chip.label}
											</Box>
										</Box>
										<Box component="b" sx={{ fontSize: 17 }}>
											{dayLabel(v.date)} · {timeLabel(v.start_time)}
										</Box>
										<Box
											component="span"
											sx={{
												fontSize: 13,
												color: DESK.muted,
												display: 'flex',
												alignItems: 'center',
												gap: '6px',
											}}
										>
											<DeskIcon d={DESK_ICONS.user} size={14} />
											{assignLine(v, policy.assignLeadMinutes, noun)}
										</Box>
									</Box>
									<Box
										component="button"
										type="button"
										onClick={() => onViewVisit(v)}
										sx={outlineBtn(DESK.primary, true)}
									>
										View visit
									</Box>
								</Box>
							)
						})}
						<Box
							sx={{
								p: '14px 24px',
								borderTop: `1px solid ${DESK.lineSoft}`,
								display: 'flex',
								alignItems: 'center',
								gap: '10px',
								flexWrap: 'wrap',
							}}
						>
							<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
								Booking ID{' '}
								<Box component="b" sx={{ color: DESK.ink, fontSize: 14 }}>
									{refOf(order.request_public_id)}
								</Box>
							</Box>
							<Box sx={{ flexGrow: 1 }} />
							<Box component="button" type="button" onClick={onAddAllToCalendar} sx={outlineBtn()}>
								<Box component="span" sx={{ mr: '8px', display: 'flex' }}>
									<DeskIcon d={DESK_ICONS.calendar} size={16} />
								</Box>
								Add to calendar
							</Box>
						</Box>
						<Box
							sx={{
								p: '14px 24px',
								borderTop: `1px solid ${DESK.lineSoft}`,
								bgcolor: '#FAFCFC',
								fontSize: 13,
								lineHeight: '19px',
								color: DESK.muted,
								borderRadius: '0 0 18px 18px',
							}}
						>
							Open a visit to see who is coming and its start code. Rescheduling and cancelling are on the
							booking.
						</Box>
					</Box>
					<ConfirmedSteps title="How each visit works" steps={steps} titleWidth={220} />
				</Box>
				<Box component="aside" sx={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
					<SummaryCard
						title="Booking summary"
						facts={[
							{ k: 'Service', v: name, s: plural(visits.length, 'visit', 'visits') },
							...(patient ? [{ k: 'Visit for', v: patient, s: relation || undefined }] : []),
							...(address ? [{ k: 'Address', v: order.address?.label ?? 'Home', s: address }] : []),
						]}
					/>
					<ConfirmedPayment
						tag="PAY PER VISIT"
						payment={{
							lines,
							totalLabel: 'To pay after each visit',
							total: inr(perVisit),
							note: 'Nothing is charged now. Each visit is paid separately, after it’s done.',
						}}
					/>
					<Box
						sx={{
							display: 'flex',
							flexDirection: 'column',
							gap: '12px',
							'& button, & a': { width: '100%', height: 52, fontSize: 15 },
						}}
					>
						<Box>
							<DeskButton label="My bookings" kind="primary" onClick={onViewBooking} />
						</Box>
						<Box>
							<DeskButton label="Back to home" kind="secondary" onClick={onBackHome} />
						</Box>
					</Box>
					<ConfirmedHelp />
				</Box>
			</Box>
		</PatientPageShell>
	)
}

// ----------------------------------------------------------------------------------------------------------------------------------------------
// view = visit / start / live
// ----------------------------------------------------------------------------------------------------------------------------------------------

type VisitStage = 'wait' | 'start' | 'live'

/** Which of the three screens a visit is on: waiting for a nurse, the nurse is on the way / at the door, or the visit is under way. */
const stageOfVisit = (v: OrderVisit): VisitStage => {
	if (/IN_PROGRESS|VERIFICATION/.test(v.status)) return 'live'
	if (/EN_ROUTE|ARRIVED/.test(v.status)) return 'start'
	return 'wait'
}

export interface NursingVisitDetailProps extends CommonProps {
	/** The page the patient came from. */
	/** The booking in the patient's bookings list. */
	visit: OrderVisit
	timeline: StatusTimeline
	/** Minutes away, when the server sends it. */
	etaMinutes?: number | null
	/** Extra cards under the right column (the other visits of the booking). */
	aside?: ReactNode
	/** Opens another visit of the booking (the badge in the heading becomes a drop-down of them). */
	onPickVisit?: (visitId: string) => void
	/** An instant order (no days): the same screen with the request time instead of a visit day, and the order's own payment lines. */
	instant?: { requestedAt: string; crumbPage: string; lines: ConfirmedLine[]; total: string }
}

export function NursingVisitDetail({
	order,
	visit,
	noun,
	crumb,
	timeline,
	etaMinutes,
	aside,
	onPickVisit,
	instant,
}: NursingVisitDetailProps) {
	const policy = orderPolicyOf(order)
	const stage = stageOfVisit(visit)
	const total = Math.max(1, order.visits?.length ?? 1)
	const name = serviceNameOf(order, 'Home care')
	const perVisit = order.totals?.per_visit ?? 0
	const provider = visit.provider ?? null
	const initials = (provider?.name ?? '')
		.split(/\s+/)
		.map((w) => w.charAt(0))
		.join('')
		.slice(0, 2)
		.toUpperCase()
	const code = (stage === 'live' ? visit.completion_code : visit.start_code) ?? ''
	const patient = order.patient?.name ?? order.patientName ?? ''
	const relation = order.patient?.relation ?? order.patientRelationship ?? ''
	const address = order.address?.street_address ?? ''
	const when = instant ? instant.requestedAt : `${dayLabel(visit.date)}, ${timeLabel(visit.start_time)}`
	const lead = leadText(policy.assignLeadMinutes)
	const first = (provider?.name ?? '').split(/\s+/)[0] || `Your ${noun}`
	const startedAt = visit.started_at
		? new Date(visit.started_at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })
		: ''

	const hero =
		stage === 'wait'
			? {
					eyebrow: `VISIT ${visit.index ?? 1} OF ${total} · BOOKED`,
					title: when,
					sub: `Your ${noun} is assigned ${lead} before the visit. We’ll notify you with their details and start code.`,
					tone: 'move' as const,
					icon: DESK_ICONS.calendar,
				}
			: stage === 'start'
				? {
						eyebrow: instant
							? `${noun.toUpperCase()} ACCEPTED`
							: `VISIT ${visit.index ?? 1} OF ${total} · ${noun.toUpperCase()} ${visit.status === 'ARRIVED' ? 'HERE' : 'ON THE WAY'}`,
						title: `${first} is ${visit.status === 'ARRIVED' ? 'at your door' : 'on the way'}`,
						sub: `Share the start code at the door. The visit begins only after they enter it.`,
						tone: 'ok' as const,
					}
				: {
						eyebrow: `VISIT ${visit.index ?? 1} OF ${total} · IN PROGRESS`,
						title: 'Your visit is in progress',
						sub: `When ${first} finishes, share the completion code to close this visit.`,
						tone: 'ok' as const,
					}

	const steps: ConfirmedStep[] =
		stage === 'live'
			? [
					{ title: 'Share the completion code', body: 'Only once the work and checks are done.' },
					{ title: `Pay ${inr(perVisit)}`, body: 'By UPI or cash. A receipt is added to your records.' },
					{ title: `Rate your ${noun}`, body: 'It helps us assign the right one next time.' },
				]
			: [
					{
						title: 'Keep the prescription ready',
						body: `The ${noun} checks it and the supplies before starting.`,
					},
					{ title: 'A clean, well-lit place', body: 'Somewhere to sit or lie down comfortably.' },
					{ title: 'Keep your phone nearby', body: `The ${noun} may call when they’re close.` },
				]

	const eta =
		stage === 'start' && etaMinutes != null ? (
			<Box
				sx={{
					boxSizing: 'border-box',
					p: '12px 16px',
					borderRadius: '14px',
					bgcolor: '#FFFFFFB8',
					border: '1px solid #FFFFFF',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
				}}
			>
				<Box component="span" sx={CAPS}>
					Arriving in
				</Box>
				<Box component="b" sx={{ fontSize: 26, lineHeight: '32px', fontVariantNumeric: 'tabular-nums' }}>
					{etaMinutes} min
				</Box>
			</Box>
		) : stage === 'live' && startedAt ? (
			<Box
				sx={{
					boxSizing: 'border-box',
					p: '12px 16px',
					borderRadius: '14px',
					bgcolor: '#FFFFFFB8',
					border: '1px solid #FFFFFF',
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
				}}
			>
				<Box component="span" sx={CAPS}>
					Started
				</Box>
				<Box component="b" sx={{ fontSize: 22 }}>
					{startedAt}
				</Box>
			</Box>
		) : undefined

	const tasks = visit.tasks ?? []
	const firstPending = tasks.findIndex((t) => !t.done)

	return (
		<PatientPageShell
			maxWidth={1120}
			hero={
				<ConfirmedHero
					crumbs={{ ...crumb, page: instant ? instant.crumbPage : `Visit ${visit.index ?? 1}` }}
					hero={{
						...hero,
						aside: eta,
						switcher:
							onPickVisit && total > 1
								? {
										options: (order.visits ?? []).map((v) => ({
											key: v.visit_public_id,
											label: `Visit ${v.index ?? 1} of ${total} · ${dayLabel(v.date)}, ${timeLabel(v.start_time)}`,
										})),
										value: visit.visit_public_id,
										onPick: onPickVisit,
									}
								: undefined,
					}}
				/>
			}
		>
			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 360px' },
					gap: '28px',
					alignItems: 'start',
				}}
			>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
					<Box
						component="section"
						aria-label="Visit progress"
						sx={{ ...BOOKING_CARD, p: '20px 24px', display: 'flex', flexDirection: 'column', gap: '14px' }}
					>
						<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
							<Box component="b" sx={sectionTitleSx}>
								Visit progress
							</Box>
							{total > 1 ? (
								<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
									Other visits are tracked separately
								</Box>
							) : null}
						</Box>
						<Box
							sx={{
								display: 'grid',
								gridTemplateColumns: `repeat(${timeline.steps.length}, 1fr)`,
								gap: '8px',
							}}
						>
							{timeline.steps.map((t) => {
								const on = t.state === 'done' || t.state === 'current'
								return (
									<Box key={t.key} sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
										<Box
											component="span"
											sx={{
												height: 5,
												borderRadius: '9999px',
												bgcolor:
													t.state === 'stopped'
														? DESK.danger
														: on
															? DESK.primary
															: DESK.cardLine,
											}}
										/>
										<Box component="b" sx={{ fontSize: 14, color: on ? DESK.ink : DESK.muted }}>
											{t.label}
										</Box>
									</Box>
								)
							})}
						</Box>
					</Box>

					<SummaryCard
						title="Visit details"
						columns={2}
						facts={[
							{ k: 'Service', v: name },
							instant
								? { k: 'Requested', v: when }
								: { k: 'When', v: when, s: `Visit ${visit.index ?? 1} of ${total}` },
							...(patient ? [{ k: 'Patient', v: patient, s: relation || undefined }] : []),
							...(address ? [{ k: 'Address', v: order.address?.label ?? 'Home', s: address }] : []),
						]}
					/>
					<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', sm: '1fr 1fr' }, gap: '20px' }}>
						<Box
							component="section"
							aria-label={`Your ${noun}`}
							sx={{
								...BOOKING_CARD,
								p: '20px 24px',
								display: 'flex',
								flexDirection: 'column',
								gap: '14px',
							}}
						>
							<Box component="span" sx={CAPS}>
								Your {noun}
							</Box>
							{provider ? (
								<>
									<Box sx={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
										<Box
											component="span"
											sx={{
												width: 52,
												height: 52,
												borderRadius: '9999px',
												bgcolor: DESK.primarySoft,
												color: DESK.primary,
												fontSize: 18,
												fontWeight: 800,
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
												overflow: 'hidden',
												flexShrink: 0,
											}}
										>
											{provider.avatar_url ? (
												<Box
													component="img"
													src={provider.avatar_url}
													alt=""
													sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
												/>
											) : (
												initials
											)}
										</Box>
										<Box sx={{ display: 'flex', flexDirection: 'column', gap: '2px', minWidth: 0 }}>
											<Box component="b" sx={{ fontSize: 17 }}>
												{provider.name}
											</Box>
											{provider.experience_years ? (
												<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
													{plural(provider.experience_years, 'yr', 'yrs')} experience
												</Box>
											) : null}
										</Box>
									</Box>
									{provider.phone ? (
										<Box sx={{ '& a': { height: 40 } }}>
											<DeskButton
												label="Call"
												kind="secondary"
												icon={DESK_ICONS.phone}
												href={`tel:${provider.phone}`}
											/>
										</Box>
									) : null}
								</>
							) : (
								<Box sx={{ display: 'flex', gap: '14px', alignItems: 'center' }}>
									<Box
										component="span"
										sx={{
											width: 52,
											height: 52,
											borderRadius: '9999px',
											bgcolor: DESK.chip,
											color: DESK.fainter,
											border: `1.5px dashed ${DESK.lineChoice}`,
											display: 'flex',
											alignItems: 'center',
											justifyContent: 'center',
											flexShrink: 0,
										}}
									>
										<DeskIcon d={DESK_ICONS.user} size={22} />
									</Box>
									<Box sx={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
										<Box component="b" sx={{ fontSize: 16 }}>
											{assignLine(visit, policy.assignLeadMinutes, noun)}
										</Box>
										<Box
											component="span"
											sx={{ fontSize: 13, lineHeight: '18px', color: DESK.muted }}
										>
											A verified {noun} near you. Name and photo shared then.
										</Box>
									</Box>
								</Box>
							)}
						</Box>
						<Box
							component="section"
							aria-label={stage === 'live' ? 'Completion code' : 'Start code'}
							sx={{
								...BOOKING_CARD,
								p: '20px 24px',
								display: 'flex',
								flexDirection: 'column',
								gap: '12px',
							}}
						>
							<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
								<Box component="span" sx={{ ...CAPS, color: DESK.primary }}>
									{stage === 'live' ? 'Completion code' : 'Start code'}
								</Box>
								<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
									{stage === 'live' ? 'Share when done' : 'Share at the door'}
								</Box>
							</Box>
							{code ? (
								<CodeBoxes code={code} />
							) : (
								<Box
									component="span"
									sx={{ fontSize: 14, color: DESK.muted, textAlign: 'center', py: '14px' }}
								>
									Shown here once a {noun} is assigned.
								</Box>
							)}
							<Box
								component="span"
								sx={{ fontSize: 13, lineHeight: '19px', color: DESK.inkSoft, textAlign: 'center' }}
							>
								{stage === 'live'
									? `Tell the ${noun} this code only once the visit is finished. It marks visit ${visit.index ?? 1} complete.`
									: stage === 'start'
										? `Tell the ${noun} this code at the door. Don’t share it on the phone.`
										: `Share this code with the ${noun} at the door. The visit starts only after they enter it.`}
							</Box>
						</Box>
					</Box>

					{stage === 'live' && tasks.length > 0 ? (
						<Box
							component="section"
							aria-label="During this visit"
							sx={{
								...BOOKING_CARD,
								p: '20px 24px',
								display: 'flex',
								flexDirection: 'column',
								gap: '12px',
							}}
						>
							<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
								<Box component="b" sx={sectionTitleSx}>
									During this visit
								</Box>
								{startedAt ? (
									<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
										Started {startedAt}
									</Box>
								) : null}
							</Box>
							{tasks.map((t, i) => {
								const current = i === firstPending
								return (
									<Box
										key={t.label}
										sx={{
											display: 'flex',
											alignItems: 'center',
											gap: '12px',
											py: '10px',
											borderTop: i ? `1px solid ${DESK.lineSoft}` : 0,
										}}
									>
										<Box
											component="span"
											sx={{
												width: 26,
												height: 26,
												borderRadius: '9999px',
												flexShrink: 0,
												bgcolor: t.done ? DESK.success : current ? DESK.primary : DESK.raised,
												color: '#FFFFFF',
												border: `1.5px solid ${t.done ? DESK.success : current ? DESK.primary : DESK.lineChoice}`,
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
											}}
										>
											<DeskIcon
												d={t.done ? DESK_ICONS.check : 'M12 12h.01'}
												size={13}
												strokeWidth={3}
											/>
										</Box>
										<Box
											component="b"
											sx={{ flexGrow: 1, fontSize: 15, fontWeight: t.done ? 600 : 800 }}
										>
											{t.label}
										</Box>
										<Box
											component="span"
											sx={{ fontSize: 13, color: current ? DESK.primary : DESK.muted }}
										>
											{t.done ? 'Done' : current ? 'In progress' : 'Up next'}
										</Box>
									</Box>
								)
							})}
						</Box>
					) : null}

					{/* only the "After the visit" card is kept; the "Before the nurse arrives" card is gone */}
					{stage === 'live' ? (
						<ConfirmedSteps title="After the visit" steps={steps} titleWidth={220} />
					) : null}
				</Box>

				<Box component="aside" sx={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
					<ConfirmedPayment
						tag={instant ? undefined : 'THIS VISIT ONLY'}
						payment={{
							lines: instant
								? instant.lines
								: [
										{ label: `Visit ${visit.index ?? 1} · ${name}`, value: inr(perVisit) },
										{ label: 'Visit fee', value: 'Free', good: true },
									],
							totalLabel: stage === 'live' ? 'To pay when done' : 'To pay after the visit',
							total: instant ? instant.total : inr(perVisit),
							note:
								stage === 'live'
									? 'Pay by UPI or cash after you share the completion code.'
									: instant
										? 'Pay by UPI or cash once the visit is done.'
										: `Nothing is charged now. Each visit is paid separately · ${inr(perVisit)} per visit.`,
						}}
					/>
					{aside}
					<ConfirmedHelp />
				</Box>
			</Box>
		</PatientPageShell>
	)
}
