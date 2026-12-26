// src/components/common/BookingConfirmed/BookingConfirmed.tsx
//
// The desktop "Booking confirmed" screen (design: booking confirmation.html, DeskSuccess): ONE layout the doctor, lab, nursing and instant-nursing
// confirmations all use. A teal-tinted hero band with the breadcrumb and the message, then two columns: on the left an optional top card (the nurse
// and start code, or the search progress), the ticket card (who, status chip, when / for / where, booking id and its actions), and "what happens
// next"; on the right the payment card, the main buttons and a help card. The pages only pass what to say, nothing here fetches.
import { Box, Menu, MenuItem } from '@mui/material'
import { useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import type { ReactNode } from 'react'
import DeskButton from '../Button/DeskButton'
import DeskIcon from '../Icon/DeskIcon'
import Breadcrumbs from '../Breadcrumbs/Breadcrumbs'
import PatientPageShell from '../../layout/PatientPageShell'
import { DESK, DESK_ICONS, DESK_TONES } from '../../../styles/deskTokens'
import type { DeskTone } from '../../../styles/deskTokens'
import { BOOKING_CARD } from '../../../features/booking/bookingStyles'

export interface ConfirmedFact {
	label: string
	value: string
	sub?: string
	/** Larger value (the time). */
	big?: boolean
	link?: { label: string; href: string }
}

export interface ConfirmedAction {
	label: string
	icon?: string
	danger?: boolean
	disabled?: boolean
	onClick: () => void
}

export interface ConfirmedStep {
	title: string
	body: string
}

export interface ConfirmedLine {
	label: string
	value: string
	/** Green (a discount or "Free"). */
	good?: boolean
}

export interface BookingConfirmedProps {
	crumbs: { section: string; to: string; page: string }
	hero: {
		eyebrow: string
		title: string
		sub: string
		/** The colour of the eyebrow badge: green for done, blue for waiting, amber for a problem. */
		tone: 'ok' | 'move' | 'wait'
		/** Icon in the badge (DESK_ICONS path); the check by default. */
		icon?: string
		sentNote?: string
		/** Makes the badge a drop-down to jump to a sibling (the other visits of a booking). */
		switcher?: { options: { key: string; label: string }[]; value: string; onPick: (key: string) => void }
		/** Extra pill under the badge (the arrival countdown). */
		aside?: ReactNode
	}
	/** A card above the ticket (your nurse and start code, the search progress). */
	top?: ReactNode
	/** A card under the ticket instead of above it (a scheduled order's list of visits). */
	afterTicket?: ReactNode
	ticket: {
		label: string
		avatar?: { src?: string; initials: string }
		icon?: string
		title: string
		sub: string
		chip: { label: string; tone: DeskTone }
		facts: ConfirmedFact[]
		/** A list under the facts (the visits). */
		below?: ReactNode
		bookingId: string
		actions?: ConfirmedAction[]
		note?: string
		/** More inside the ticket (the tip picker). */
		extra?: ReactNode
	}
	stepsTitle: string
	steps: ConfirmedStep[]
	/** Colour the first step amber (a fasting warning). */
	warnFirst?: boolean
	payment: {
		lines: ConfirmedLine[]
		totalLabel: string
		total: string
		note: string
		receipt?: () => void
	}
	actions: {
		primary: { label: string; onClick: () => void; loading?: boolean }
		secondary?: { label: string; onClick: () => void }
		note?: string
		/** The buttons sit one under the other by default; false puts them side by side. */
		stacked?: boolean
		/** A third, red button under the two (Cancel request). */
		danger?: { label: string; onClick: () => void }
	}
	/** Extra cards at the foot of the right column. */
	aside?: ReactNode
}

const HERO_TONE = {
	ok: { fg: DESK.success },
	move: { fg: DESK.info },
	wait: { fg: DESK.warning },
} as const

/** The small spaced capitals above a fact. */
const CAPS = {
	fontSize: 12,
	lineHeight: '16px',
	fontWeight: 800,
	letterSpacing: '0.06em',
	textTransform: 'uppercase',
	color: DESK.muted,
} as const

/** Copies the id; false when the browser blocks the clipboard (the id stays on screen to read). */
const copyId = async (id: string): Promise<boolean> => {
	try {
		await navigator.clipboard.writeText(id)
		return true
	} catch {
		return false
	}
}

/** The teal-tinted band under the navbar: breadcrumb, title, message and the status badge. */
export function ConfirmedHero({ crumbs, hero }: Pick<BookingConfirmedProps, 'crumbs' | 'hero'>) {
	const fg = HERO_TONE[hero.tone].fg
	const [menuAt, setMenuAt] = useState<HTMLElement | null>(null)
	return (
		<Box
			role="status"
			aria-live="polite"
			sx={{
				position: 'relative',
				overflow: 'hidden',
				px: '24px',
				background: 'linear-gradient(120deg, #E3F0EF 0%, #F4F9F9 100%)',
			}}
		>
			<Box
				aria-hidden="true"
				sx={{
					position: 'absolute',
					right: -70,
					top: -150,
					width: 480,
					height: 480,
					borderRadius: '9999px',
					bgcolor: '#E6EEEE',
				}}
			/>
			<Box
				sx={{
					position: 'relative',
					maxWidth: 1120,
					mx: 'auto',
					pt: '24px',
					pb: '36px',
					display: 'flex',
					alignItems: 'center',
					gap: '28px',
					flexWrap: { xs: 'wrap', md: 'nowrap' },
				}}
			>
				<Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
					<Breadcrumbs items={[{ label: crumbs.section, to: crumbs.to }, { label: crumbs.page }]} />
					<Box
						component="h1"
						sx={{
							m: '4px 0 0',
							fontSize: { xs: 30, md: 40 },
							lineHeight: { xs: '38px', md: '48px' },
							fontWeight: 800,
							letterSpacing: '-0.02em',
						}}
					>
						{hero.title}
					</Box>
					<Box component="p" sx={{ m: 0, fontSize: 16, lineHeight: '24px', color: DESK.inkSoft }}>
						{hero.sub}
					</Box>
					{hero.sentNote ? (
						<Box
							component="span"
							sx={{
								mt: '2px',
								display: 'inline-flex',
								alignItems: 'center',
								gap: '8px',
								fontSize: 13,
								color: '#6B7F84',
							}}
						>
							<DeskIcon d={DESK_ICONS.send} size={14} />
							{hero.sentNote}
						</Box>
					) : null}
				</Box>
				<Box sx={{ flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '12px', width: 300 }}>
					<Box
						component={hero.switcher ? 'button' : 'div'}
						type={hero.switcher ? 'button' : undefined}
						aria-haspopup={hero.switcher ? 'menu' : undefined}
						onClick={
							hero.switcher ? (e: React.MouseEvent<HTMLElement>) => setMenuAt(e.currentTarget) : undefined
						}
						sx={{
							boxSizing: 'border-box',
							font: 'inherit',
							textAlign: 'left',
							cursor: hero.switcher ? 'pointer' : 'default',
							p: '14px 16px',
							borderRadius: '14px',
							bgcolor: '#FFFFFFB8',
							border: '1px solid #FFFFFF',
							display: 'flex',
							gap: '12px',
							alignItems: 'center',
						}}
					>
						<Box
							component="span"
							sx={{
								flexShrink: 0,
								width: 40,
								height: 40,
								borderRadius: '50%',
								bgcolor: fg,
								color: '#FFFFFF',
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
							}}
						>
							<DeskIcon d={hero.icon ?? DESK_ICONS.check} size={20} strokeWidth={hero.icon ? 2.4 : 3} />
						</Box>
						<Box
							component="b"
							sx={{ fontSize: 13, lineHeight: '18px', letterSpacing: '0.06em', color: fg }}
						>
							{hero.eyebrow}
						</Box>
						{hero.switcher ? (
							<Box component="span" sx={{ ml: 'auto', color: fg, display: 'flex' }}>
								<DeskIcon d={DESK_ICONS.chevronDown} size={18} />
							</Box>
						) : null}
					</Box>
					{hero.switcher ? (
						<Menu
							anchorEl={menuAt}
							open={!!menuAt}
							onClose={() => setMenuAt(null)}
							anchorOrigin={{ vertical: 'bottom', horizontal: 'left' }}
							transformOrigin={{ vertical: 'top', horizontal: 'left' }}
							slotProps={{
								paper: {
									sx: {
										mt: '8px',
										// as wide as the badge card, styled like the cards of the page
										width: menuAt ? menuAt.getBoundingClientRect().width : 300,
										borderRadius: '14px',
										border: `1px solid ${DESK.line}`,
										bgcolor: '#FFFFFF',
										boxShadow: '0 12px 32px rgba(15, 55, 60, 0.14)',
									},
								},
								list: { sx: { p: '6px', display: 'flex', flexDirection: 'column', gap: '4px' } },
							}}
						>
							{hero.switcher.options.map((o) => {
								const on = o.key === hero.switcher?.value
								const [head, ...rest] = o.label.split(' · ')
								return (
									<MenuItem
										key={o.key}
										selected={on}
										onClick={() => {
											setMenuAt(null)
											if (!on) hero.switcher?.onPick(o.key)
										}}
										sx={{
											p: '10px 12px',
											borderRadius: '10px',
											display: 'flex',
											alignItems: 'center',
											gap: '10px',
											'&.Mui-selected, &.Mui-selected:hover': { bgcolor: DESK.primaryTint },
											'&:hover': { bgcolor: DESK.page },
										}}
									>
										<Box
											sx={{
												display: 'flex',
												flexDirection: 'column',
												gap: '2px',
												flexGrow: 1,
												minWidth: 0,
											}}
										>
											<Box component="b" sx={{ fontSize: 14, color: DESK.ink }}>
												{head}
											</Box>
											<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
												{rest.join(' · ')}
											</Box>
										</Box>
										{on ? (
											<Box component="span" sx={{ color: DESK.primary, display: 'flex' }}>
												<DeskIcon d={DESK_ICONS.check} size={16} strokeWidth={3} />
											</Box>
										) : null}
									</MenuItem>
								)
							})}
						</Menu>
					) : null}
					{hero.aside}
				</Box>
			</Box>
		</Box>
	)
}

/** The ticket: who, the status chip, the facts, the dashed tear line and the booking id with its actions. */
export function ConfirmedTicket({ ticket }: Pick<BookingConfirmedProps, 'ticket'>) {
	const tone = DESK_TONES[ticket.chip.tone]
	// "Copied": the copy icon turns into a tick for a moment and a toast says so, so the patient sees it worked
	const [copied, setCopied] = useState(false)
	useEffect(() => {
		if (!copied) return
		const id = setTimeout(() => setCopied(false), 1800)
		return () => clearTimeout(id)
	}, [copied])
	const handleCopy = async () => {
		if (await copyId(ticket.bookingId)) {
			setCopied(true)
			toast.success('Booking ID copied')
		} else {
			toast.error('Could not copy. Please copy the ID by hand.')
		}
	}
	return (
		<Box component="section" aria-label={ticket.label} sx={{ ...BOOKING_CARD, position: 'relative' }}>
			<Box sx={{ p: '20px 24px', display: 'flex', gap: '16px', alignItems: 'center' }}>
				{ticket.avatar ? (
					<Box
						component="span"
						sx={{
							flexShrink: 0,
							width: 56,
							height: 56,
							borderRadius: '9999px',
							bgcolor: DESK.primarySoft,
							color: DESK.primary,
							fontSize: 19,
							fontWeight: 800,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							overflow: 'hidden',
						}}
					>
						{ticket.avatar.src ? (
							<Box
								component="img"
								src={ticket.avatar.src}
								alt=""
								sx={{ width: '100%', height: '100%', objectFit: 'cover' }}
							/>
						) : (
							ticket.avatar.initials
						)}
					</Box>
				) : (
					<Box
						component="span"
						sx={{
							flexShrink: 0,
							width: 56,
							height: 56,
							borderRadius: '16px',
							bgcolor: DESK.primarySoft,
							color: DESK.primary,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
						}}
					>
						<DeskIcon d={ticket.icon ?? DESK_ICONS.homeCare} size={26} />
					</Box>
				)}
				<Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '3px' }}>
					<Box component="b" sx={{ fontSize: 19, lineHeight: '25px' }}>
						{ticket.title}
					</Box>
					<Box component="span" sx={{ fontSize: 14, lineHeight: '20px', color: DESK.muted }}>
						{ticket.sub}
					</Box>
				</Box>
				<Box
					component="span"
					sx={{
						flexShrink: 0,
						height: 28,
						px: '12px',
						borderRadius: '8px',
						bgcolor: tone.bg,
						color: tone.fg,
						fontSize: 13,
						fontWeight: 800,
						display: 'flex',
						alignItems: 'center',
					}}
				>
					{ticket.chip.label}
				</Box>
			</Box>

			<Box
				aria-hidden="true"
				sx={{ position: 'relative', height: 0, borderTop: `2px dashed ${DESK.lineStrong}`, mx: '24px' }}
			/>

			<Box
				sx={{
					p: '20px 24px',
					display: 'grid',
					gridTemplateColumns: { xs: '1fr', sm: '1.3fr 0.9fr 1.4fr' },
					gap: '24px',
				}}
			>
				{ticket.facts.map((f) => (
					<Box key={f.label} sx={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
						<Box component="span" sx={CAPS}>
							{f.label}
						</Box>
						<Box
							component="b"
							sx={{
								fontSize: f.big ? 20 : 16,
								lineHeight: 1.3,
								fontWeight: 800,
								overflowWrap: 'anywhere',
							}}
						>
							{f.value}
						</Box>
						{f.sub ? (
							<Box
								component="span"
								sx={{ fontSize: 13, lineHeight: '18px', color: DESK.muted, overflowWrap: 'anywhere' }}
							>
								{f.sub}
							</Box>
						) : null}
						{f.link ? (
							<Box
								component="a"
								href={f.link.href}
								target="_blank"
								rel="noreferrer"
								sx={{
									mt: '2px',
									alignSelf: 'flex-start',
									display: 'inline-flex',
									alignItems: 'center',
									gap: '6px',
									fontSize: 14,
									fontWeight: 800,
									color: DESK.primary,
									textDecoration: 'none',
								}}
							>
								<DeskIcon d={DESK_ICONS.pin} size={15} />
								{f.link.label}
							</Box>
						) : null}
					</Box>
				))}
			</Box>

			{/* the booking id (and its buttons) sit above the list under the facts (the visits) */}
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
				<Box
					component="span"
					sx={{ fontSize: 13, color: DESK.muted, display: 'inline-flex', alignItems: 'center', gap: '8px' }}
				>
					Booking ID
					<Box component="b" sx={{ color: DESK.ink, fontSize: 14 }}>
						{ticket.bookingId}
					</Box>
					<Box
						component="button"
						type="button"
						aria-label={copied ? 'Booking ID copied' : 'Copy booking ID'}
						onClick={() => void handleCopy()}
						sx={{
							width: 28,
							height: 28,
							border: 0,
							borderRadius: '8px',
							bgcolor: 'transparent',
							color: copied ? DESK.success : DESK.primary,
							display: 'inline-flex',
							alignItems: 'center',
							justifyContent: 'center',
							cursor: 'pointer',
						}}
					>
						{copied ? (
							<DeskIcon d={DESK_ICONS.check} size={18} strokeWidth={3} />
						) : (
							<DeskIcon d="M9 9h10v10H9zM5 15V5h10" />
						)}
					</Box>
				</Box>
				<Box sx={{ flexGrow: 1 }} />
				{ticket.actions?.map((a) => (
					<Box
						key={a.label}
						component="button"
						type="button"
						disabled={a.disabled}
						onClick={a.onClick}
						sx={{
							height: 40,
							px: '14px',
							borderRadius: '10px',
							border: `1px solid ${DESK.lineStrong}`,
							bgcolor: DESK.raised,
							color: a.danger ? DESK.danger : DESK.ink,
							fontFamily: 'inherit',
							fontSize: 14,
							fontWeight: 700,
							display: 'inline-flex',
							alignItems: 'center',
							gap: '8px',
							cursor: 'pointer',
							whiteSpace: 'nowrap',
							'&:hover': { bgcolor: DESK.page },
							'&:disabled': { color: DESK.fainter, cursor: 'default' },
						}}
					>
						{a.icon ? <DeskIcon d={a.icon} size={16} /> : null}
						{a.label}
					</Box>
				))}
			</Box>
			{ticket.note ? (
				<Box sx={{ px: '24px', pb: '16px', mt: '-4px', fontSize: 13, color: DESK.muted, textAlign: 'right' }}>
					{ticket.note}
				</Box>
			) : null}

			{ticket.below}
			{ticket.extra}
		</Box>
	)
}

/** "What happens next": numbered rows in a bordered list. */
export function ConfirmedSteps({
	title,
	steps,
	warnFirst = false,
	titleWidth = 170,
}: {
	title: string
	steps: ConfirmedStep[]
	warnFirst?: boolean
	titleWidth?: number
}) {
	return (
		<Box
			component="section"
			aria-label={title}
			sx={{ ...BOOKING_CARD, p: '20px 24px', display: 'flex', flexDirection: 'column', gap: '16px' }}
		>
			<Box component="h2" sx={{ m: 0, fontSize: 17, lineHeight: '24px', fontWeight: 800 }}>
				{title}
			</Box>
			<Box
				component="ol"
				sx={{
					m: 0,
					p: 0,
					listStyle: 'none',
					border: `1px solid ${DESK.cardLine}`,
					borderRadius: '14px',
					overflow: 'hidden',
				}}
			>
				{steps.map((s, i) => {
					const warn = warnFirst && i === 0
					return (
						<Box
							component="li"
							key={s.title}
							sx={{
								minHeight: 56,
								boxSizing: 'border-box',
								p: '12px 18px',
								borderTop: i ? `1px solid ${DESK.lineSoft}` : 0,
								bgcolor: warn ? DESK.warningSoft : DESK.raised,
								display: 'grid',
								gridTemplateColumns: {
									xs: '28px minmax(0, 1fr)',
									sm: `28px ${titleWidth}px minmax(0, 1fr)`,
								},
								columnGap: '16px',
								alignItems: 'center',
							}}
						>
							<Box
								component="span"
								aria-hidden="true"
								sx={{
									width: 28,
									height: 28,
									borderRadius: '9999px',
									bgcolor: warn ? DESK.warning : DESK.primarySoft,
									color: warn ? '#FFFFFF' : DESK.primary,
									fontSize: 13,
									fontWeight: 800,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
								}}
							>
								{i + 1}
							</Box>
							<Box component="b" sx={{ fontSize: 15, lineHeight: '20px' }}>
								{s.title}
							</Box>
							<Box
								component="span"
								sx={{
									fontSize: 14,
									lineHeight: '20px',
									color: warn ? '#6B4200' : DESK.inkSoft,
									gridColumn: { xs: '2', sm: 'auto' },
								}}
							>
								{s.body}
							</Box>
						</Box>
					)
				})}
			</Box>
		</Box>
	)
}

/** The Payment card of the right column. */
export function ConfirmedPayment({ payment, tag }: { payment: BookingConfirmedProps['payment']; tag?: string }) {
	return (
		<Box
			component="section"
			aria-label="Payment"
			sx={{ ...BOOKING_CARD, p: '22px 24px', display: 'flex', flexDirection: 'column', gap: '12px' }}
		>
			<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
				<Box component="h2" sx={{ m: 0, fontSize: 17, fontWeight: 800 }}>
					Payment
				</Box>
				{tag ? (
					<Box component="span" sx={{ fontSize: 12, fontWeight: 700, color: DESK.muted }}>
						{tag}
					</Box>
				) : null}
			</Box>
			{payment.lines.map((l) => (
				<Box key={l.label} sx={{ display: 'flex', justifyContent: 'space-between', gap: '12px', fontSize: 15 }}>
					<Box component="span" sx={{ color: DESK.inkSoft }}>
						{l.label}
					</Box>
					<Box
						component="span"
						sx={{ fontWeight: l.good ? 700 : 500, color: l.good ? DESK.success : DESK.ink }}
					>
						{l.value}
					</Box>
				</Box>
			))}
			<Box
				sx={{
					pt: '12px',
					borderTop: `1px dashed ${DESK.lineStrong}`,
					display: 'flex',
					justifyContent: 'space-between',
					alignItems: 'baseline',
					gap: '12px',
				}}
			>
				<Box component="b" sx={{ fontSize: 16 }}>
					{payment.totalLabel}
				</Box>
				<Box component="b" sx={{ fontSize: 22 }}>
					{payment.total}
				</Box>
			</Box>
			<Box component="span" sx={{ fontSize: 13, lineHeight: '19px', color: DESK.muted }}>
				{payment.note}
			</Box>
			{payment.receipt ? (
				<Box
					component="button"
					type="button"
					onClick={payment.receipt}
					sx={{
						alignSelf: 'flex-start',
						p: 0,
						border: 0,
						bgcolor: 'transparent',
						color: DESK.primary,
						fontFamily: 'inherit',
						fontSize: 14,
						fontWeight: 800,
						display: 'flex',
						alignItems: 'center',
						gap: '6px',
						cursor: 'pointer',
					}}
				>
					<DeskIcon d={DESK_ICONS.download} size={16} />
					Download receipt
				</Box>
			) : null}
		</Box>
	)
}

/** "Need help with this booking?" */
export function ConfirmedHelp() {
	return (
		<Box
			sx={{
				mt: '6px',
				p: '14px 16px',
				...BOOKING_CARD,
				borderRadius: '14px',
				display: 'flex',
				gap: '12px',
				alignItems: 'center',
			}}
		>
			<Box
				component="span"
				aria-hidden="true"
				sx={{
					width: 36,
					height: 36,
					flexShrink: 0,
					borderRadius: '10px',
					bgcolor: DESK.primarySoft,
					color: DESK.primary,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
				}}
			>
				<DeskIcon d={DESK_ICONS.phone} size={18} />
			</Box>
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '1px', fontSize: 13 }}>
				<Box component="b" sx={{ fontSize: 14 }}>
					Need help with this booking?
				</Box>
				<Box component="span" sx={{ color: DESK.muted }}>
					Call 080 4567 8900 · 24/7
				</Box>
			</Box>
		</Box>
	)
}

export default function BookingConfirmed(props: BookingConfirmedProps) {
	const { crumbs, hero, top, afterTicket, ticket, stepsTitle, steps, warnFirst, payment, actions, aside } = props
	return (
		<PatientPageShell maxWidth={1120} hero={<ConfirmedHero crumbs={crumbs} hero={hero} />}>
			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'minmax(0, 1fr) 360px' },
					gap: '28px',
					alignItems: 'start',
				}}
			>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', minWidth: 0 }}>
					{top}
					<ConfirmedTicket ticket={ticket} />
					{afterTicket}
					{steps.length > 0 ? (
						<ConfirmedSteps title={stepsTitle} steps={steps} warnFirst={warnFirst} />
					) : null}
				</Box>
				<Box
					component="aside"
					sx={{
						display: 'flex',
						flexDirection: 'column',
						gap: '14px',
						// stays in view while the left column scrolls (below the fixed navbar)
						position: { xs: 'static', md: 'sticky' },
						top: 88,
					}}
				>
					<ConfirmedPayment payment={payment} />
					<Box
						sx={{
							display: 'flex',
							flexDirection: actions.stacked === false ? 'row' : 'column',
							gap: actions.stacked === false ? '10px' : '12px',
							'& > div': { flex: 1, minWidth: 0 },
							'& button, & a': { width: '100%', height: 52, fontSize: 15 },
						}}
					>
						<Box>
							<DeskButton
								label={actions.primary.label}
								kind="primary"
								loading={actions.primary.loading}
								onClick={actions.primary.onClick}
							/>
						</Box>
						{actions.secondary ? (
							<Box>
								<DeskButton
									label={actions.secondary.label}
									kind="secondary"
									onClick={actions.secondary.onClick}
								/>
							</Box>
						) : null}
						{actions.danger ? (
							<Box>
								<DeskButton
									label={actions.danger.label}
									kind="danger"
									onClick={actions.danger.onClick}
								/>
							</Box>
						) : null}
					</Box>
					{actions.note ? (
						<Box
							component="span"
							sx={{ px: '8px', fontSize: 13, lineHeight: '19px', color: DESK.muted, textAlign: 'center' }}
						>
							{actions.note}
						</Box>
					) : null}
					{aside}
					<ConfirmedHelp />
				</Box>
			</Box>
		</PatientPageShell>
	)
}
