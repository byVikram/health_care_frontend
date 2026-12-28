// src/features/bookings/useBookingActions.tsx
//
// What the buttons of a booking's detail panel do on the WEB. Only bookings that have a web page get buttons:
//   doctor appointment (still open)  Get directions / View details, Reschedule (the drawer), Cancel (a reason, then the status call)
//   doctor appointment (closed)      the server's own buttons: Visit summary / View details -> the appointment page, Book again -> search
//   pharmacy order                   View order / Track / View report -> the order page
//   lab booking                      View / Track / Reschedule / Cancel -> the lab order page; View report -> its report page;
//                                    Book again -> the lab tests
//   home care the web books          nursing, physiotherapy, rehab, home care, medical equipment: Track / View details / Book again -> that service's order page
//   other home care                  nothing to press: managed in the app (the panel says so)
import axios from 'axios'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import { ROUTES } from '../../constants/routes'
import { carePath, careKeyOf, type CareServiceKey } from '../nursing/careServices'
import {
	cancelOrder,
	fetchOrder,
	isScheduled,
	nursingErrorMessage,
	rescheduleVisit,
	type NursingOrder,
	type OrderVisit,
} from '../nursing/nursingService'
import { isOpenVisit, nextVisitId } from '../nursing/nursingVisit'
import {
	cancelOrder as cancelLabOrder,
	fetchOrder as fetchLabOrder,
	labErrorMessage,
	type ApiOrder as LabApiOrder,
} from '../lab/labService'
import { getAppointmentById, getAppointmentStatusId, updateAppointmentsStatus } from '../../services/appointmentService'
import type { DeskButtonKind } from '../../components/common/Button/DeskButton'
import type { ReasonOutcome } from '../../components/common/Modal/ReasonDialog'
import type { BookingAction, BookingItem } from './bookingsTypes'
import { bookingKey, isChangeableAppointment, mapsUrl, placeOf } from './bookingListUtils'
import { useRescheduleFlow } from './useRescheduleFlow'

export interface PanelAction {
	key: string
	label: string
	kind: DeskButtonKind
	icon?: string
	/** A link (opened in a new tab) instead of a click handler. */
	href?: string
	run?: () => void
	loading?: boolean
}

/** The home-care service of a booking when the web has a booking flow for it (nursing, physiotherapy, rehab, home care, medical equipment), else null. */
export const careKeyOfBooking = (item: BookingItem) =>
	item.category === 'ancillary' ? careKeyOf(item.service?.key) : null
export const isNursing = (item: BookingItem) => careKeyOfBooking(item) !== null

export const CANCEL_REASONS = [
	'Feeling better',
	'Booked by mistake',
	'Found another time',
	'Doctor not convenient',
	'Other reason',
] as const

// Medicines are ordered through LabStack now and no pincode is served yet.
const MEDICINES_SOON = 'Medicine delivery is coming soon in your area.'

export function useBookingActions(onChanged: () => void) {
	const navigate = useNavigate()
	const reschedule = useRescheduleFlow(onChanged)
	const [busyKey, setBusyKey] = useState<string | null>(null)
	const [cancelItem, setCancelItem] = useState<BookingItem | null>(null)
	// a home-care visit being moved: the order (for its other visits and rules) and the visit
	const [careMove, setCareMove] = useState<{ order: NursingOrder; visit: OrderVisit } | null>(null)
	const [careMoveBusy, setCareMoveBusy] = useState(false)
	// a lab pickup being moved: the order as the server has it (its slot and what may change)
	const [labMove, setLabMove] = useState<LabApiOrder | null>(null)

	const openDetail = (item: BookingItem) => {
		if (item.category === 'pharmacy') toast.info(MEDICINES_SOON)
		else if (item.category === 'lab') navigate(ROUTES.LAB.ORDER.replace(':orderId', item.target.id))
		else if (careKeyOfBooking(item))
			navigate(carePath(careKeyOfBooking(item) as CareServiceKey, 'order', item.target.id), {
				state: { fromBookings: true },
			})
		else navigate(ROUTES.PORTAL.APPOINTMENT_DETAIL.replace(':appointmentId', item.target.id))
	}

	/** Each starter answers whether its reschedule window opened (the cancel window stays when it did not). */
	const startReschedule = async (item: BookingItem): Promise<boolean> => {
		const key = `${bookingKey(item)}:reschedule`
		setBusyKey(key)
		try {
			reschedule.start(await getAppointmentById(item.target.id))
			return true
		} catch (err) {
			// the shared API client has already shown the server's reason
			if (!axios.isAxiosError(err)) toast.error('Could not open the reschedule options. Please try again.')
			return false
		} finally {
			setBusyKey(null)
		}
	}

	/** The cancel window's call: the window shows the spinner, closes on success and shows the error itself. */
	const confirmCancel = async (reason: string, note: string): Promise<ReasonOutcome> => {
		if (!cancelItem) return { ok: false, error: 'There is nothing to cancel.' }
		try {
			if (cancelItem.category === 'lab') {
				await cancelLabOrder(cancelItem.target.id, reason || null)
				onChanged()
				return { ok: true, message: 'Your order was cancelled' }
			}
			if (cancelItem.category === 'ancillary') {
				// a home-care order: the whole booking (a search that is still on, or a nurse-less order)
				await cancelOrder(cancelItem.target.id, note ? `${reason}: ${note}` : reason)
				onChanged()
				return { ok: true, message: 'Your booking was cancelled' }
			}
			const res = await updateAppointmentsStatus(
				cancelItem.target.id,
				await getAppointmentStatusId('cancelled'),
				note ? `${reason}: ${note}` : reason
			)
			if (!res.success) return { ok: false, error: res.message || 'Failed to cancel the booking.' }
			onChanged()
			return { ok: true, message: res.message || 'Booking cancelled' }
		} catch (err) {
			if (cancelItem.category === 'lab') return { ok: false, error: labErrorMessage(err) }
			if (cancelItem.category === 'ancillary')
				return { ok: false, error: nursingErrorMessage(err, 'Could not cancel the booking.') }
			// a failed call has already shown the server's reason (the shared API client toasts it)
			return {
				ok: false,
				error: axios.isAxiosError(err)
					? 'Could not cancel the booking. Please try again.'
					: 'Something went wrong. Please try again.',
			}
		}
	}

	/** Lab: reads the order, then opens the pickup dialog when the server still allows a move. */
	const startLabReschedule = async (item: BookingItem): Promise<boolean> => {
		const key = `${bookingKey(item)}:reschedule`
		setBusyKey(key)
		try {
			const order = await fetchLabOrder(item.target.id)
			if (!order.can_reschedule || !order.appointment_at) {
				toast.info('This order cannot be rescheduled now.')
				return false
			}
			setLabMove(order)
			return true
		} catch (err) {
			toast.error(labErrorMessage(err))
			return false
		} finally {
			setBusyKey(null)
		}
	}

	/** Home care: loads the order, then opens the move dialog for its next open visit (the server says which can move). */
	const startCareReschedule = async (item: BookingItem): Promise<boolean> => {
		const key = `${bookingKey(item)}:reschedule`
		setBusyKey(key)
		try {
			const order = await fetchOrder(item.target.id)
			const visits = order.visits ?? []
			const movable = visits.filter((v) => isOpenVisit(v) && v.can_reschedule !== false)
			const visit = movable.find((v) => v.visit_public_id === nextVisitId(visits)) ?? movable[0]
			if (!isScheduled(order) || order.visit_edits === false || !visit) {
				toast.info('This booking cannot be rescheduled now.')
				return false
			}
			setCareMove({ order, visit })
			return true
		} catch (err) {
			toast.error(nursingErrorMessage(err, 'Could not open the reschedule options. Please try again.'))
			return false
		} finally {
			setBusyKey(null)
		}
	}

	const confirmCareMove = async (date: string, time: string) => {
		if (!careMove) return
		setCareMoveBusy(true)
		try {
			await rescheduleVisit(careMove.order.request_public_id, careMove.visit.visit_public_id, date, time)
			toast.success('Visit moved')
			setCareMove(null)
			onChanged()
		} catch (err) {
			toast.error(nursingErrorMessage(err, 'Could not move the visit.'))
		} finally {
			setCareMoveBusy(false)
		}
	}

	/** One of the server's own buttons, mapped to what it does on the web. */
	const serverAction = (item: BookingItem, action: BookingAction, kind: DeskButtonKind): PanelAction => {
		if (action.key === 'book_again') {
			if (item.category === 'pharmacy')
				return { key: action.key, label: action.label, kind, run: () => toast.info(MEDICINES_SOON) }
			const careKey = careKeyOfBooking(item)
			const to =
				item.category === 'lab' ? ROUTES.LAB.HOME : careKey ? carePath(careKey, 'home') : ROUTES.DOCTORS.SEARCH
			return { key: action.key, label: action.label, kind, run: () => navigate(to) }
		}
		if (action.key === 'view_report' && item.category === 'lab') {
			return {
				key: action.key,
				label: action.label,
				kind,
				run: () => navigate(ROUTES.LAB.REPORT.replace(':orderId', item.target.id)),
			}
		}
		// a completed home-care booking opens as a summary (the server says so too; this keeps an older server right)
		const label =
			action.key === 'view' && isNursing(item) && item.status.label === 'Completed'
				? 'View summary'
				: action.label
		return { key: action.key, label, kind, run: () => openDetail(item) }
	}

	const directionsOf = (item: BookingItem): string | null => {
		const asked = [item.actions.primary?.key, item.actions.secondary?.key].includes('directions')
		const place = placeOf(item.where)
		return asked && place ? mapsUrl(place) : null
	}

	/** The buttons of the detail panel, top to bottom. Empty when the booking is managed in the app. */
	const actionsFor = (item: BookingItem): PanelAction[] => {
		if (item.category === 'doctor' && isChangeableAppointment(item)) {
			const directions = directionsOf(item)
			const first: PanelAction = directions
				? { key: 'directions', label: 'Get directions', kind: 'primary', href: directions }
				: { key: 'view', label: 'View details', kind: 'primary', run: () => openDetail(item) }
			return [
				first,
				// with Get directions first, View details is the second button (otherwise it is already the first)
				...(directions
					? [{ key: 'view', label: 'View details', kind: 'secondary' as const, run: () => openDetail(item) }]
					: []),
				{
					key: 'reschedule',
					label: 'Reschedule',
					kind: 'secondary',
					loading: busyKey === `${bookingKey(item)}:reschedule`,
					run: () => void startReschedule(item),
				},
				{
					key: 'cancel',
					label: 'Cancel',
					kind: 'danger',
					run: () => setCancelItem(item),
				},
			]
		}
		if (item.category === 'doctor' || item.category === 'pharmacy' || item.category === 'lab' || isNursing(item)) {
			const out: PanelAction[] = []
			if (item.actions.primary) out.push(serverAction(item, item.actions.primary, 'primary'))
			if (item.actions.secondary) out.push(serverAction(item, item.actions.secondary, 'secondary'))
			// a lab or nursing booking always has its order page to open
			if ((item.category === 'lab' || isNursing(item)) && out.length === 0) {
				out.push({
					key: 'view',
					label: item.category === 'lab' ? 'View order' : 'View booking',
					kind: 'primary',
					run: () => openDetail(item),
				})
			}
			// an open lab order can be moved or cancelled (the server has the last word when the button is pressed)
			if (item.category === 'lab' && item.status.tone !== 'done') {
				if (item.starts_at)
					out.push({
						key: 'reschedule',
						label: 'Reschedule',
						kind: 'secondary',
						loading: busyKey === `${bookingKey(item)}:reschedule`,
						run: () => void startLabReschedule(item),
					})
				out.push({ key: 'cancel', label: 'Cancel', kind: 'danger', run: () => setCancelItem(item) })
			}
			// an open home-care booking can be moved (only one that has a day and time) or cancelled; the server has the last word
			if (isNursing(item) && item.status.tone !== 'done') {
				if (item.starts_at)
					out.push({
						key: 'reschedule',
						label: 'Reschedule',
						kind: 'secondary',
						loading: busyKey === `${bookingKey(item)}:reschedule`,
						run: () => void startCareReschedule(item),
					})
				out.push({
					key: 'cancel',
					label: 'Cancel',
					kind: 'danger',
					run: () => setCancelItem(item),
				})
			}
			return out
		}
		return []
	}

	return {
		actionsFor,
		openDetail,
		startReschedule,
		startLabReschedule,
		startCareReschedule,
		cancel: {
			item: cancelItem,
			close: () => setCancelItem(null),
			confirm: confirmCancel,
		},
		drawerProps: reschedule.drawerProps,
		labMove: {
			order: labMove,
			close: () => setLabMove(null),
			done: () => {
				setLabMove(null)
				onChanged()
			},
		},
		careMove: {
			ctx: careMove,
			busy: careMoveBusy,
			close: () => setCareMove(null),
			confirm: confirmCareMove,
		},
	}
}
