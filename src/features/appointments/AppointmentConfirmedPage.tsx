// src/features/appointments/AppointmentConfirmedPage.tsx
//
// Shown after a booking and its symptoms card (PaymentPage). The route state carries only the appointment id and how the patient chose
// to pay (the server keeps no payment method yet); everything else is read from the appointment itself (GET /api/appointments/{id}),
// the same call the appointment details page makes. The "Before your visit" tips are the app's own copy, as in the mobile app: the
// server has no endpoint for them.
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Box, Container, Typography } from '@mui/material'
import { toast } from 'react-toastify'
import AppButton from '../../components/common/Button/AppButton'
import BookingConfirmed from '../../components/common/BookingConfirmed/BookingConfirmed'
import type { ConfirmedFact } from '../../components/common/BookingConfirmed/BookingConfirmed'
import AppLoader from '../../components/common/Loader/AppLoader'
import ReasonDialog from '../../components/common/Modal/ReasonDialog'
import { CANCEL_REASONS } from '../bookings/useBookingActions'
import { useRescheduleFlow } from '../bookings/useRescheduleFlow'
import RescheduleDrawer from '../doctor/search/components/RescheduleDrawer'
import { ROUTES } from '../../constants/routes'
import { getAppointmentById, getAppointmentStatusId, updateAppointmentsStatus } from '../../services/appointmentService'
import type { Appointment } from '../../types/appointment'
import { buildS3Url } from '../../utils/s3'
import { formatINR } from '../../utils/Utils'
import { DESK_ICONS } from '../../styles/deskTokens'

interface ConfirmedState {
	appointmentId: string
	/** 'later' = the patient chose to pay at the clinic */
	paymentChoice?: 'now' | 'later'
	/** What the patient picked on the payment page: 'Pay at clinic', 'Phone Pe', ... */
	paymentMethodLabel?: string
}

const CLINIC_STEPS = [
	{ title: 'Bring your reports', body: 'Recent lab results and a list of your medicines.' },
	{ title: 'Arrive 10 minutes early', body: 'Show your booking ID at the front desk to check in.' },
	{
		title: 'Prescription in the app',
		body: "We'll add the doctor's notes and prescription to your records after the visit.",
	},
]

const VIDEO_STEPS = [
	{ title: 'Find a quiet, well-lit spot', body: 'The doctor needs to see and hear you clearly.' },
	{ title: 'Keep reports and medicines handy', body: 'You can share photos of reports during the call.' },
	{ title: 'Check your internet', body: 'Wi-Fi or strong mobile data works best.' },
]

/** '2026-09-24' as a local date (new Date('2026-09-24') would be read as UTC and can land on the day before). */
const parseDate = (value: string): Date | null => {
	const [y, m, d] = value.slice(0, 10).split('-').map(Number)
	if (!y || !m || !d) return null
	return new Date(y, m - 1, d)
}

const formatDay = (value: string): string => {
	const date = parseDate(value)
	return date ? date.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' }) : value
}

/** "today" / "tomorrow" / "on Thu, 24 Sep" for the "See you ..." line. */
const relativeDayPhrase = (value: string): string => {
	const date = parseDate(value)
	if (!date) return value ? `on ${value}` : ''
	const today = new Date()
	today.setHours(0, 0, 0, 0)
	const days = Math.round((date.getTime() - today.getTime()) / 86_400_000)
	if (days === 0) return 'today'
	if (days === 1) return 'tomorrow'
	return `on ${formatDay(value)}`
}

/** '17:30:00' -> '5:30 PM' */
const formatTime = (value: string): string => {
	const [h, m] = value.split(':').map(Number)
	if (Number.isNaN(h) || Number.isNaN(m)) return value
	return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}

const statusLabel = (appt: Appointment): string =>
	typeof appt.status === 'string' ? appt.status : (appt.status as { label: string }).label

/** Shortens a long booking id in the middle: 01f0c167-ce13-…-edc530162f1e */
const shortenId = (id: string) => (id.length > 18 ? `${id.slice(0, 13)}…${id.slice(-6)}` : id)

const capitalise = (s: string) => s.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())

export default function AppointmentConfirmedPage() {
	const location = useLocation()
	const navigate = useNavigate()
	const state = (location.state as ConfirmedState | null) ?? null
	const appointmentId = state?.appointmentId ?? ''

	const [appt, setAppt] = useState<Appointment | null>(null)
	const [loading, setLoading] = useState(Boolean(appointmentId))
	const [error, setError] = useState(false)
	// bumped after a reschedule or a cancel so the appointment is read again
	const [reloadKey, setReloadKey] = useState(0)
	const [cancelOpen, setCancelOpen] = useState(false)
	const [cancelBusy, setCancelBusy] = useState(false)
	const reschedule = useRescheduleFlow(() => setReloadKey((k) => k + 1))

	// A refresh keeps the router state, but a pasted link has none: there is nothing to show, so go to the patient's bookings.
	useEffect(() => {
		if (!appointmentId) navigate(ROUTES.BOOKINGS, { replace: true })
	}, [appointmentId, navigate])

	useEffect(() => {
		if (!appointmentId) return
		let cancelled = false
		getAppointmentById(appointmentId)
			.then((data) => {
				if (!cancelled) setAppt(data)
			})
			.catch(() => {
				if (!cancelled) setError(true)
			})
			.finally(() => {
				if (!cancelled) setLoading(false)
			})
		return () => {
			cancelled = true
		}
	}, [appointmentId, reloadKey])

	if (!appointmentId) return null

	const confirmCancel = async (reason: string, note: string) => {
		setCancelBusy(true)
		try {
			const res = await updateAppointmentsStatus(
				appointmentId,
				await getAppointmentStatusId('cancelled'),
				note ? `${reason}: ${note}` : reason
			)
			if (res.success) {
				toast.success(res.message || 'Booking cancelled')
				setCancelOpen(false)
				setReloadKey((k) => k + 1)
			} else {
				toast.error(res.message || 'Failed to cancel the booking')
			}
		} catch {
			toast.error('Something went wrong. Please try again.')
		} finally {
			setCancelBusy(false)
		}
	}

	const goToMyBookings = () => navigate(`${ROUTES.BOOKINGS}?category=doctor`)

	if (loading) {
		return <AppLoader message="Loading your appointment" />
	}

	// The booking itself succeeded: if its details cannot be read, still let the patient open it.
	if (error || !appt) {
		return (
			<Container maxWidth="sm" sx={{ py: 8, textAlign: 'center' }}>
				<Typography fontWeight={700} fontSize={22} mb={1}>
					You&apos;re all booked
				</Typography>
				<Typography color="text.secondary" mb={3}>
					We could not load the details just now. Your appointment is saved.
				</Typography>
				<Box sx={{ display: 'flex', gap: 1.5 }}>
					<AppButton label="My bookings" fullWidth borderRadius="10px" onClick={goToMyBookings} />
				</Box>
			</Container>
		)
	}

	const isVideo = String(appt.appointment_mode).replace(' ', '_') === 'video_call'
	const payAtClinic = state?.paymentChoice === 'later'
	const status = statusLabel(appt)
	const confirmed = status.toLowerCase() === 'confirmed'
	const pending = status.toLowerCase() === 'pending'
	// only a booking that is still open can be moved or cancelled
	const open = confirmed || pending
	const steps = isVideo ? VIDEO_STEPS : CLINIC_STEPS
	const doctorName = appt.doctor?.name ?? ''
	const specialty = appt.doctor?.speciality ?? appt.doctor?.specialty ?? appt.doctor?.specialization ?? ''
	const place = appt.hospital?.name ?? ''
	const time = formatTime(appt.start_time)
	const sentence = [
		'See you',
		relativeDayPhrase(appt.appointment_date),
		time ? `at ${time}` : '',
		isVideo ? 'for your video call' : place ? `at ${place}` : '',
	]
		.filter(Boolean)
		.join(' ')

	const facts: ConfirmedFact[] = [
		{
			label: 'When',
			value: appt.end_time ? `${time} – ${formatTime(appt.end_time)}` : time,
			sub: formatDay(appt.appointment_date),
			big: true,
		},
		{ label: 'For', value: appt.patient?.name || 'You' },
		{
			label: 'Where',
			value: isVideo ? 'Video consultation' : place || '—',
			sub: isVideo ? undefined : appt.hospital?.address || undefined,
			link:
				!isVideo && (appt.hospital?.address || place)
					? {
							label: 'Get directions',
							href: `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
								[place, appt.hospital?.address].filter(Boolean).join(', ')
							)}`,
						}
					: undefined,
		},
	]
	const fee = appt.fees > 0 ? formatINR(appt.fees) : ''
	// As the mobile app words it: what is owed or paid, and how. No amount is shown when the server has none.
	const payment = {
		lines: [
			{ label: 'Consultation fee', value: fee || '—' },
			{ label: 'Booking fee', value: 'Free', good: true },
		],
		totalLabel: payAtClinic
			? 'To pay at the clinic'
			: state?.paymentMethodLabel
				? `Paid via ${state.paymentMethodLabel}`
				: 'Paid',
		total: fee || '—',
		note: payAtClinic
			? 'Nothing was charged online. Pay at the clinic after your visit.'
			: 'Your payment was successful.',
		receipt: payAtClinic ? undefined : () => toast.info('Coming soon'),
	}

	return (
		<>
			<BookingConfirmed
				crumbs={{ section: 'Find doctors', to: ROUTES.DOCTORS.SEARCH, page: 'Appointment confirmed' }}
				hero={{
					eyebrow: pending ? 'AWAITING CONFIRMATION' : 'APPOINTMENT CONFIRMED',
					title: "You're all booked",
					sub: `${sentence}.`,
					tone: pending ? 'wait' : 'ok',
					sentNote: 'Details sent by SMS and to your email',
				}}
				ticket={{
					label: 'Appointment',
					avatar: {
						src: buildS3Url(appt.doctor?.avatar_s3_key) || undefined,
						initials: doctorName.replace(/^Dr\.?\s*/i, '').charAt(0),
					},
					title: doctorName,
					sub: [specialty, isVideo ? 'Video call' : 'In-clinic visit'].filter(Boolean).join(' · '),
					chip: confirmed
						? { label: 'Confirmed', tone: 'ok' }
						: { label: pending ? 'Awaiting confirmation' : capitalise(status), tone: 'wait' },
					facts,
					bookingId: shortenId(appt.booking_id ?? appt.id),
					actions: [
						{
							label: 'Add to calendar',
							icon: DESK_ICONS.calendar,
							onClick: () => toast.info('Coming soon'),
						},
						...(open
							? [
									{
										label: 'Reschedule',
										icon: DESK_ICONS.calendar,
										onClick: () => reschedule.start(appt),
									},
									{
										label: 'Cancel',
										icon: DESK_ICONS.close,
										danger: true,
										onClick: () => setCancelOpen(true),
									},
								]
							: []),
					],
				}}
				stepsTitle={isVideo ? 'Get ready for the call' : 'Before your visit'}
				steps={steps}
				payment={payment}
				actions={{
					primary: { label: 'My bookings', onClick: goToMyBookings },
					secondary: { label: 'Back to home', onClick: () => navigate(ROUTES.ROOT) },
				}}
			/>
			<RescheduleDrawer {...reschedule.drawerProps} />
			<ReasonDialog
				open={cancelOpen}
				title="Cancel this booking?"
				sub={[doctorName, formatDay(appt.appointment_date), time].filter(Boolean).join(' · ')}
				body="The doctor is told and the slot is released."
				reasons={CANCEL_REASONS}
				noteLabel="Anything else you would like to add (optional)"
				okLabel="Cancel booking"
				cancelLabel="Keep booking"
				danger
				busy={cancelBusy}
				onClose={() => setCancelOpen(false)}
				onConfirm={(reason, note) => void confirmCancel(reason, note)}
			/>
		</>
	)
}
