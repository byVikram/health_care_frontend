// src/features/admin/orders/orderFormat.ts
//
// How the lab and medicine order pages word things.
import type { DatePreset } from '../../../components/common/FilterBar/dateRange'
import { ROUTES } from '../../../constants/routes'
import type { DeskTone } from '../../../styles/deskTokens'
import type { OrderKind, OrderRow } from './types'

export const ORDER_STATUS: Record<string, { label: string; tone: DeskTone }> = {
	placing: { label: 'Confirming', tone: 'wait' },
	placed: { label: 'Placed', tone: 'quiet' },
	confirmed: { label: 'Confirmed', tone: 'move' },
	scheduled: { label: 'Scheduled', tone: 'move' },
	on_the_way: { label: 'On the way', tone: 'move' },
	sample_collected: { label: 'Sample collected', tone: 'move' },
	processing: { label: 'Processing', tone: 'lilac' },
	report_ready: { label: 'Report ready', tone: 'ok' },
	packed: { label: 'Packed', tone: 'lilac' },
	out_for_delivery: { label: 'Out for delivery', tone: 'move' },
	delivered: { label: 'Delivered', tone: 'ok' },
	needs_attention: { label: 'Needs attention', tone: 'bad' },
	cancel_requested: { label: 'Cancel requested', tone: 'wait' },
	reschedule_requested: { label: 'Reschedule requested', tone: 'wait' },
	cancelled: { label: 'Cancelled', tone: 'bad' },
}

export const statusOf = (status: string) =>
	ORDER_STATUS[status] ?? { label: status.replace(/_/g, ' '), tone: 'quiet' as const }

export const TYPE_LABEL: Record<string, string> = {
	HOME_SAMPLE: 'Home sample',
	CENTER_VISIT: 'At lab',
	HOME_DELIVERY: 'Delivery',
}

export const KIND_PAGE: Record<
	OrderKind,
	{
		title: string
		subtitle: string
		listRoute: string
		orderRoute: string
		partnerLabel: string
		/** What the button that asks the partner says. */
		refreshLabel: string
		defaultPeriod: DatePreset
		/** Which dates the list can be filtered by. */
		dateBy: { value: string; label: string }[]
		statuses: string[]
	}
> = {
	lab: {
		title: 'Lab orders',
		subtitle:
			'Every lab test booked on Karolahealth. Lab partners handle collection and reports; statuses sync from them automatically.',
		listRoute: ROUTES.ADMIN.LAB_ORDERS,
		orderRoute: ROUTES.ADMIN.LAB_ORDER,
		partnerLabel: 'Lab partner',
		refreshLabel: 'Fetch from lab',
		defaultPeriod: 'today',
		dateBy: [
			{ value: 'order', label: 'Order date' },
			{ value: 'collection', label: 'Collection date' },
			{ value: 'report', label: 'Report date' },
		],
		statuses: [
			'placing',
			'placed',
			'scheduled',
			'on_the_way',
			'sample_collected',
			'processing',
			'report_ready',
			'needs_attention',
			'reschedule_requested',
			'cancel_requested',
			'cancelled',
		],
	},
	pharmacy: {
		title: 'Pharmacy orders',
		subtitle:
			'Medicine orders across the platform. Pharmacy partners check prescriptions, pack and deliver; statuses sync from them.',
		listRoute: ROUTES.ADMIN.PHARMACY_ORDERS,
		orderRoute: ROUTES.ADMIN.PHARMACY_ORDER,
		partnerLabel: 'Pharmacy',
		refreshLabel: 'Fetch from pharmacy',
		defaultPeriod: '7d',
		dateBy: [{ value: 'order', label: 'Order date' }],
		statuses: [
			'placing',
			'placed',
			'confirmed',
			'packed',
			'out_for_delivery',
			'delivered',
			'needs_attention',
			'cancelled',
		],
	},
}

const dayName = (date: Date) => {
	const days = Math.round((new Date(date).setHours(0, 0, 0, 0) - new Date().setHours(0, 0, 0, 0)) / 86_400_000)
	if (days === 0) return 'Today'
	if (days === -1) return 'Yesterday'
	if (days === 1) return 'Tomorrow'
	return date.toLocaleDateString('en-IN', {
		day: 'numeric',
		month: 'short',
		...(date.getFullYear() === new Date().getFullYear() ? {} : { year: 'numeric' }),
	})
}

/** "Today 10:00 AM", "28 Oct 9:00 AM". The time is read as written: the server sends Indian wall-clock time. */
export const stampText = (value: string | null | undefined) => {
	if (!value) return '—'
	const date = new Date(value)
	const time = date.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()
	return `${dayName(date)} ${time}`
}

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? '' : 's'}`

/** "2 tests · 1 package", "3 medicines". */
export const countsText = (kind: OrderKind, row: OrderRow) => {
	if (kind === 'pharmacy') return plural(row.counts.medicines ?? 0, 'medicine')
	const parts = [
		row.counts.tests ? plural(row.counts.tests, 'test') : '',
		row.counts.packages ? plural(row.counts.packages, 'package') : '',
	]
	return parts.filter(Boolean).join(' · ') || '0 tests'
}

export const prescriptionText = (row: OrderRow) => {
	const count = row.counts.need_prescription ?? 0
	return count ? `${count} ${count === 1 ? 'needs' : 'need'} a prescription` : 'No prescription needed'
}

export const doctorTitle = (name: string) => (/^dr\b/i.test(name) ? name : `Dr. ${name}`)

export const paymentText = (kind: OrderKind, status: string) => {
	if (status === 'pay_on_collection') return kind === 'lab' ? 'Pay on collection' : 'Pay on delivery'
	const text = status.replace(/_/g, ' ')
	return text.charAt(0).toUpperCase() + text.slice(1)
}
