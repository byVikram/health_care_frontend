// src/features/lab/LabBookedPage.tsx
//
// Step 3, "Booking confirmed" (design: booking confirmation.html, Desktop 2): the shared BookingConfirmed screen (hero, ticket with when / for /
// where, what happens next, payment, and the way on). It shows the order the
// Review page just placed (in the booking store); with none, there is nothing to show and the page goes back to the tests.
import { useState } from 'react'
import { useNavigate, Navigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import BookingConfirmed from '../../components/common/BookingConfirmed/BookingConfirmed'
import { ROUTES } from '../../constants/routes'
import { DESK_ICONS } from '../../styles/deskTokens'
import { downloadVisitCalendar } from '../booking/visitCalendar'
import { labBooking, useLabBooking } from './labBookingStore'
import { commaDate, inr, plural } from '../booking/bookingFormat'
import { useOneShotPage } from '../../hooks/useGoBack'

export default function LabBookedPage() {
	useOneShotPage()
	const navigate = useNavigate()
	const { order } = useLabBooking()
	// Set when the person leaves by a button: clearing the booking then must not send them to the lab home instead.
	const [leaving, setLeaving] = useState(false)

	// Nothing was just booked (a refresh, or the page opened directly): the order itself is at its own address, the tests are here.
	if (!order) return leaving ? null : <Navigate to={ROUTES.LAB.HOME} replace />

	const isHome = order.where === 'home'
	const visit = order.visits[0]
	const date = visit ? commaDate(visit.date) : ''
	const time = visit?.time ?? ''
	const savings = Math.max(0, order.mrpTotal - order.total)
	const names = order.items.map((i) => i.name)
	const tat = order.labTatHours ? `within ${plural(order.labTatHours, 'hour', 'hours')}` : 'usually within 24 hours'
	const where = isHome ? 'At home' : (order.labName ?? order.addressTitle)

	const startFresh = (to: string) => {
		setLeaving(true)
		// replace: the confirmation is not a place to come Back to once the person moves on (its booking is cleared)
		navigate(to, { replace: true })
		labBooking.startOver()
	}

	const addToCalendar = () => {
		const ok = downloadVisitCalendar({
			orderId: order.id,
			title: isHome ? 'Lab tests · home sample collection' : `Lab tests · ${where}`,
			date: visit?.date ?? '',
			time,
			location: isHome ? order.addressSub : [where, order.addressSub].filter(Boolean).join(', '),
			notes: `Karolahealth order ${order.id}. For ${order.patientName}.`,
		})
		if (ok) toast.success('Calendar file downloaded')
		else toast.info('There is no visit time to add yet')
	}

	const fastingStep = order.fasting
		? { title: 'Fast for 10–12 hours', body: 'No food before your slot. Water is fine.' }
		: { title: 'Check the preparation', body: 'Some tests need fasting. The lab will tell you if yours does.' }

	return (
		<BookingConfirmed
			crumbs={{ section: 'Lab tests', to: ROUTES.LAB.HOME, page: 'Booking confirmed' }}
			hero={{
				eyebrow: isHome ? 'BOOKING CONFIRMED · PAY AT COLLECTION' : 'BOOKING CONFIRMED · PAY AT THE LAB',
				title: 'Your tests are booked',
				sub: isHome
					? `A phlebotomist will collect your sample at home on ${date} at ${time}.`
					: `See you at ${where} on ${date} at ${time}.`,
				tone: 'ok',
				sentNote: 'Details sent by SMS and to your email',
			}}
			ticket={{
				label: 'Lab test booking',
				icon: DESK_ICONS.lab,
				title: names.length > 2 ? `${names.slice(0, 2).join(' + ')} +${names.length - 2}` : names.join(' + '),
				sub: `${plural(order.items.length, 'test', 'tests')} · ${isHome ? 'Sample collected at home' : 'Visit the lab'}`,
				chip: { label: 'Confirmed', tone: 'ok' },
				facts: [
					{ label: isHome ? 'Collection' : 'Visit', value: time, sub: date, big: true },
					{ label: 'For', value: order.patientName },
					{ label: 'Where', value: where, sub: order.addressSub },
				],
				bookingId: order.id,
				actions: [{ label: 'Add to calendar', icon: DESK_ICONS.calendar, onClick: addToCalendar }],
			}}
			stepsTitle={isHome ? 'Before the collection' : 'Before your visit'}
			warnFirst={order.fasting}
			steps={[
				fastingStep,
				isHome
					? { title: 'Phlebotomist calls', body: 'Shortly before arriving. Keep an ID ready.' }
					: { title: 'Arrive 10 min early', body: 'Show your booking at the front desk.' },
				{ title: 'Reports online', body: `We’ll notify you when results are ready, ${tat}.` },
			]}
			payment={{
				lines: [
					{ label: `Tests (${order.items.length})`, value: inr(order.mrpTotal) },
					...(savings > 0 ? [{ label: 'Discount', value: `−${inr(savings)}`, good: true }] : []),
					...(isHome ? [{ label: 'Home collection', value: 'Free', good: true }] : []),
				],
				totalLabel: isHome ? 'To pay at collection' : 'To pay at the lab',
				total: inr(order.total),
				note: `${savings > 0 ? `You saved ${inr(savings)} · ` : ''}${
					isHome ? 'Cash or UPI when we visit.' : 'Cash, card or UPI at the front desk.'
				} Nothing was charged online.`,
			}}
			actions={{
				primary: {
					label: 'My bookings',
					onClick: () => startFresh(`${ROUTES.BOOKINGS}?category=lab`),
				},
				secondary: { label: 'Back to lab tests', onClick: () => startFresh(ROUTES.LAB.HOME) },
			}}
		/>
	)
}
