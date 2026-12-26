// src/features/lab/LabReviewPage.tsx
//
// Step 2 of the lab booking, "Review & pay" (desktop designs 3 and "Visit a lab · 3"): what the patient pays with, and on the right the
// amount, when and where, who the tests are for and the bill. Payment is on collection only (the backend takes no online payment), so
// "Pay with" has the one option, the button places the order, and the order is booked without a payment step.
import { slotStillOffered } from './labSlotCheck'
import { Box } from '@mui/material'
import ArrowBack from '@mui/icons-material/ArrowBack'
import axios from 'axios'
import { useEffect, useState, type ChangeEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import { collapseLabFlow, markLabFlowStart } from './labFlowHistory'
import { toast } from 'react-toastify'
import DeskButton from '../../components/common/Button/DeskButton'
import DeskIcon from '../../components/common/Icon/DeskIcon'
import { ROUTES } from '../../constants/routes'
import { DESK, DESK_ICONS } from '../../styles/deskTokens'
import LabReviewSummary from './components/LabReviewSummary'
import { LAB_ICONS } from './labConstants'
import { commaDate, inr, timeLabel } from '../booking/bookingFormat'
import { labBooking, totalsOf, useLabBooking } from './labBookingStore'
import { orderFromApi } from './labOrder'
import { labErrorMessage, placeOrder } from './labService'
import PatientPageShell from '../../components/layout/PatientPageShell'
import PillToggle from '../../components/common/PillToggle/PillToggle'

const NOTE_MAX = 300

type PayWhen = 'now' | 'later'
type OnlineMethod = 'upi' | 'card' | 'netbanking'

// Online payment is not built yet (the backend takes none), so these only look right; Pay now says so.
const ONLINE_METHODS: { value: OnlineMethod; title: string; sub: string; icon: string }[] = [
	{
		value: 'upi',
		title: 'UPI',
		sub: 'Pay from any UPI app',
		icon: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
	},
	{
		value: 'card',
		title: 'Credit or debit card',
		sub: 'Visa, Mastercard, RuPay',
		icon: 'M3 6h18v12H3zM3 10h18M6 15h4',
	},
	{
		value: 'netbanking',
		title: 'Net banking',
		sub: 'All major Indian banks',
		icon: 'M3 9l9-5 9 5M5 10v8M9.5 10v8M14.5 10v8M19 10v8M3 20h18',
	},
]
const COMING_SOON = 'Online payment is coming soon. Choose Pay later to book now.'

export default function LabReviewPage() {
	const navigate = useNavigate()
	useEffect(() => markLabFlowStart(false), [])
	const booking = useLabBooking()
	const [note, setNote] = useState(() => labBooking.get().note)
	const [placing, setPlacing] = useState(false)
	const [payWhen, setPayWhen] = useState<PayWhen>('later')
	const [online, setOnline] = useState<OnlineMethod>('upi')
	const [upiId, setUpiId] = useState('')
	const [problem, setProblem] = useState<{ message: string; conflict: boolean } | null>(null)

	// Re-check on open with the server: the picked time may have gone while the page was away. Payment is on collection, nothing to choose.
	useEffect(() => {
		if (labBooking.get().method !== 'later') labBooking.set({ method: 'later' })
		let active = true
		void (async () => {
			if (await slotStillOffered(labBooking.get())) return
			if (!active) return
			labBooking.set({ slot: null })
			toast.info('That time is no longer available. Please pick a new one.')
		})()
		return () => {
			active = false
		}
	}, [])

	// An order already placed from this cart: never place a second one (Back from the confirmation lands here).
	if (booking.order) return <Navigate to={ROUTES.LAB.BOOKED} replace />
	if (booking.cart.length === 0) return <Navigate to={ROUTES.LAB.HOME} replace />
	if (!booking.addressId || !booking.lab || !booking.slot || booking.quoteTotal == null || !booking.patientName) {
		return <Navigate to={ROUTES.LAB.CART} replace />
	}

	const isHome = booking.where === 'home'
	const { items, total, savings } = totalsOf(booking)
	const { lab, slot } = booking
	const payLabel = isHome ? 'Pay at collection' : 'Pay at the lab'
	const paySub = isHome ? 'Cash or UPI when we visit' : 'Cash, card or UPI at the front desk'
	const payNote = isHome
		? `Your slot is held now. Keep ${inr(total)} ready for the phlebotomist · nothing to pay now.`
		: `Your slot is held now. Pay ${inr(total)} at ${lab.name} when you arrive · nothing to pay now.`

	const place = async () => {
		const b = labBooking.get()
		if (!b.lab || !b.slot || !b.addressId || b.quoteTotal == null || placing) return
		setPlacing(true)
		setProblem(null)
		try {
			const trimmed = note.trim()
			const api = await placeOrder({
				patientId: b.patientKey === 'self' ? undefined : b.patientKey,
				addressId: b.addressId,
				itemIds: b.cart,
				labId: b.lab.id,
				service: b.where === 'home' ? 'HOME_SAMPLE' : 'CENTER_VISIT',
				date: b.slot.date,
				time: b.slot.time,
				expectedTotal: b.quoteTotal,
				note: trimmed,
			})
			const placed = orderFromApi(api, { ...b, note: trimmed })
			const showConfirmation = () => {
				labBooking.set({ order: placed })
				navigate(ROUTES.LAB.BOOKED)
			}
			// Go back to the page before the lab flow and open the confirmation from there: the lab pages (home, cart, this review) leave the
			// history, so Back from the confirmation goes to that page, never to the review (a second order) or the emptied cart.
			if (!collapseLabFlow(showConfirmation)) {
				// not known where the flow started: this page is replaced by Home first, so the history reads [... Home, confirmation]
				labBooking.set({ order: placed })
				navigate(ROUTES.PORTAL.HOME, { replace: true })
				navigate(ROUTES.LAB.BOOKED)
			}
		} catch (err) {
			const conflict = axios.isAxiosError(err) && err.response?.status === 409
			setProblem({ message: labErrorMessage(err), conflict })
			// 409: the time, the lab or the price changed. When the time is gone the pick is cleared (the cart page then shows the new times),
			// asked of the server rather than read from the message; the cart is kept either way.
			const code = axios.isAxiosError(err)
				? (err.response?.data as { code?: string } | undefined)?.code
				: undefined
			const gone = code === 'SLOT_UNAVAILABLE' || (code == null && !(await slotStillOffered(labBooking.get())))
			if (conflict && gone) {
				toast.error(labErrorMessage(err))
				labBooking.set({ slot: null })
			}
		} finally {
			setPlacing(false)
		}
	}

	return (
		<PatientPageShell>
			<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
				<Box
					component={Link}
					to={ROUTES.LAB.CART}
					replace
					aria-label="Back to cart & slot"
					title="Back to cart & slot"
					sx={{
						color: DESK.primary,
						display: 'inline-flex',
						alignItems: 'center',
						'&:hover': { color: DESK.ink },
					}}
				>
					<ArrowBack />
				</Box>
			</Box>

			<Box
				sx={{
					display: 'flex',
					flexDirection: { xs: 'column', lg: 'row' },
					gap: '28px',
					alignItems: { xs: 'stretch', lg: 'flex-start' },
				}}
			>
				<Box
					component="section"
					sx={{
						flexGrow: 1,
						minWidth: 0,
						bgcolor: DESK.raised,
						border: `1px solid ${DESK.cardLine}`,
						borderRadius: '18px',
						p: '24px',
						display: 'flex',
						flexDirection: 'column',
						gap: '12px',
					}}
				>
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							gap: '16px',
							flexWrap: 'wrap',
							mb: '4px',
						}}
					>
						<Box>
							<Box component="h1" sx={{ m: 0, fontSize: 28, fontWeight: 800 }}>
								Pay with
							</Box>
							<Box component="span" sx={{ fontSize: 15, color: DESK.muted }}>
								Secure payment · confirmed instantly
							</Box>
						</Box>
						<Box sx={{ width: 300 }}>
							<PillToggle<PayWhen>
								value={payWhen}
								onChange={setPayWhen}
								size="lg"
								ariaLabel="When to pay"
								options={[
									{ value: 'now', label: 'Pay now' },
									{ value: 'later', label: 'Pay later' },
								]}
							/>
						</Box>
					</Box>
					{payWhen === 'now' ? (
						<>
							<Box
								role="radiogroup"
								aria-label="Payment method"
								sx={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}
							>
								{ONLINE_METHODS.map((m) => {
									const on = online === m.value
									return (
										<Box
											key={m.value}
											component="button"
											type="button"
											role="radio"
											aria-checked={on}
											onClick={() => setOnline(m.value)}
											sx={{
												position: 'relative',
												flex: '1 1 160px',
												textAlign: 'left',
												p: '18px',
												borderRadius: '14px',
												border: `1.5px solid ${on ? DESK.primary : DESK.cardLine}`,
												bgcolor: on ? DESK.primarySoft : DESK.raised,
												color: DESK.ink,
												fontFamily: 'inherit',
												cursor: 'pointer',
												display: 'flex',
												flexDirection: 'column',
												gap: '4px',
											}}
										>
											<Box
												component="span"
												sx={{
													width: 42,
													height: 42,
													mb: '14px',
													borderRadius: '11px',
													bgcolor: on ? DESK.raised : DESK.primarySoft,
													color: DESK.primary,
													display: 'flex',
													alignItems: 'center',
													justifyContent: 'center',
												}}
											>
												<DeskIcon d={m.icon} size={20} />
											</Box>
											<Box component="b" sx={{ fontSize: 16 }}>
												{m.title}
											</Box>
											<Box component="span" sx={{ fontSize: 14, color: DESK.muted }}>
												{m.sub}
											</Box>
											{on ? (
												<Box
													component="span"
													sx={{
														position: 'absolute',
														top: 14,
														right: 14,
														width: 30,
														height: 30,
														borderRadius: '9999px',
														bgcolor: DESK.primary,
														color: '#FFFFFF',
														display: 'flex',
														alignItems: 'center',
														justifyContent: 'center',
													}}
												>
													<DeskIcon d={DESK_ICONS.check} size={16} strokeWidth={3} />
												</Box>
											) : null}
										</Box>
									)
								})}
							</Box>
							{online === 'upi' ? (
								<Box
									sx={{
										p: '18px 28px 20px',
										borderRadius: '14px',
										border: `1px solid ${DESK.cardLine}`,
										bgcolor: DESK.primaryTint,
										display: 'flex',
										flexDirection: 'column',
										gap: '8px',
									}}
								>
									<Box component="label" htmlFor="lab-upi-id" sx={{ fontSize: 15, fontWeight: 800 }}>
										UPI ID
									</Box>
									<Box
										component="input"
										id="lab-upi-id"
										value={upiId}
										onChange={(e: ChangeEvent<HTMLInputElement>) => setUpiId(e.target.value)}
										placeholder="yourname@bank"
										autoComplete="off"
										sx={{
											boxSizing: 'border-box',
											width: '100%',
											height: 54,
											px: '16px',
											border: `1.5px solid ${DESK.field}`,
											borderRadius: '10px',
											fontFamily: 'inherit',
											fontSize: 18,
											color: DESK.ink,
										}}
									/>
									<Box component="span" sx={{ fontSize: 14, color: DESK.muted }}>
										You&apos;ll get a payment request in your UPI app.
									</Box>
								</Box>
							) : null}
						</>
					) : null}
					{payWhen === 'later' ? (
						<Box
							role="radiogroup"
							aria-label="Payment method"
							sx={{
								borderRadius: '14px',
								border: `1.5px solid ${DESK.primary}`,
								bgcolor: '#FBFDFD',
								overflow: 'hidden',
							}}
						>
							<Box
								role="radio"
								aria-checked
								sx={{ p: '16px', display: 'flex', alignItems: 'center', gap: '14px', color: DESK.ink }}
							>
								<Box
									component="span"
									sx={{
										width: 42,
										height: 42,
										borderRadius: '11px',
										bgcolor: DESK.primarySoft,
										color: DESK.primary,
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
									}}
								>
									<DeskIcon d={LAB_ICONS.cash} size={20} />
								</Box>
								<Box component="span" sx={{ flexGrow: 1, display: 'flex', flexDirection: 'column' }}>
									<Box component="b" sx={{ fontSize: 16 }}>
										{payLabel}
									</Box>
									<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
										{paySub}
									</Box>
								</Box>
								<Box
									component="span"
									sx={{
										width: 22,
										height: 22,
										boxSizing: 'border-box',
										borderRadius: '9999px',
										border: `6px solid ${DESK.primary}`,
									}}
								/>
							</Box>
							<Box
								component="p"
								sx={{
									m: 0,
									p: '0 16px 18px 72px',
									fontSize: 14,
									lineHeight: '20px',
									color: DESK.muted,
								}}
							>
								{payNote}
							</Box>
						</Box>
					) : null}

					<Box
						component="label"
						sx={{
							mt: '8px',
							display: 'flex',
							flexDirection: 'column',
							gap: '6px',
							fontSize: 13,
							fontWeight: 700,
						}}
					>
						<Box component="span" sx={{ fontSize: 18, fontWeight: 800 }}>
							Note for the {isHome ? 'phlebotomist' : 'lab'}{' '}
							<Box component="span" sx={{ fontWeight: 400 }}>
								(optional)
							</Box>
						</Box>
						<Box
							component="textarea"
							rows={3}
							maxLength={NOTE_MAX}
							value={note}
							onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setNote(e.target.value)}
							placeholder={
								isHome
									? 'e.g. Ring the bell twice, third floor'
									: 'e.g. I need a wheelchair at the entrance'
							}
							sx={{
								boxSizing: 'border-box',
								width: '100%',
								p: '10px 12px',
								border: `1.5px solid ${DESK.field}`,
								borderRadius: '10px',
								fontFamily: 'inherit',
								fontSize: 15,
								lineHeight: '22px',
								color: DESK.ink,
								resize: 'vertical',
							}}
						/>
						<Box component="span" sx={{ fontSize: 12, fontWeight: 500, color: DESK.muted }}>
							Don&apos;t put health details here.
						</Box>
					</Box>
				</Box>

				<Box
					component="aside"
					sx={{
						position: 'sticky',
						top: 88,
						width: 400,
						maxWidth: '100%',
						flexShrink: 0,
						'& > *': { boxSizing: 'border-box', width: '100%' },
						display: 'flex',
						flexDirection: 'column',
						gap: '14px',
					}}
				>
					<LabReviewSummary
						total={total}
						savings={savings}
						whenTime={timeLabel(slot.time)}
						whenDate={commaDate(slot.date)}
						whereTitle={isHome ? 'At home' : lab.name}
						whereSub={
							isHome
								? booking.addressLine
								: lab.distanceKm != null
									? `${lab.distanceKm.toFixed(1)} km away`
									: ''
						}
						patientName={booking.patientName}
						patientRelation={booking.patientRelation}
						items={items.map((i) => ({ id: i.id, name: i.name, price: i.price }))}
						isHome={isHome}
					/>
					{problem ? (
						<Box
							role="alert"
							sx={{
								p: '12px 14px',
								borderRadius: '12px',
								bgcolor: DESK.dangerSoft,
								color: DESK.danger,
								fontSize: 13,
								lineHeight: '18px',
								fontWeight: 600,
								display: 'flex',
								flexDirection: 'column',
								gap: '8px',
							}}
						>
							{problem.message}
							{problem.conflict ? (
								<Box
									component={Link}
									to={ROUTES.LAB.CART}
									sx={{
										color: DESK.danger,
										fontWeight: 800,
										textDecoration: 'underline',
										alignSelf: 'flex-start',
									}}
								>
									Back to cart &amp; slot
								</Box>
							) : null}
						</Box>
					) : null}
					<Box
						sx={{
							width: '100%',
							boxSizing: 'border-box',
							'& button': { width: '100%', height: 54, fontSize: 16, borderRadius: '12px' },
						}}
					>
						<DeskButton
							label={
								placing
									? 'Placing your order…'
									: payWhen === 'now'
										? `Pay ${inr(total)}`
										: 'Place order'
							}
							kind="primary"
							icon={payWhen === 'now' ? DESK_ICONS.lock : DESK_ICONS.check}
							loading={placing}
							onClick={() => (payWhen === 'now' ? toast.info(COMING_SOON) : void place())}
						/>
					</Box>
					<Box component="span" sx={{ textAlign: 'center', fontSize: 12, color: DESK.muted }}>
						{payWhen === 'now'
							? 'By continuing you agree to the booking terms.'
							: 'By placing this order you agree to the booking terms.'}
					</Box>
					{payWhen === 'now' ? (
						<Box component="span" sx={{ textAlign: 'center', fontSize: 12, color: DESK.muted }}>
							Payments are encrypted. We never store your CVV.
						</Box>
					) : null}
				</Box>
			</Box>
		</PatientPageShell>
	)
}
