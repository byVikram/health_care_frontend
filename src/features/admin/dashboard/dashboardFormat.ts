// src/features/admin/dashboard/dashboardFormat.ts
//
// How the dashboard writes money, changes and dates.
import { DESK } from '../../../styles/deskTokens'
import type { BookingLine } from './types'

export const LINES: Record<BookingLine, { label: string; color: string }> = {
	consults: { label: 'Consults', color: DESK.primary },
	visits: { label: 'Ancillary visits', color: DESK.mint },
	lab: { label: 'Lab', color: DESK.lilac },
	pharmacy: { label: 'Pharmacy', color: DESK.amber },
}

/** ₹32,900 · ₹3.50 L · ₹2.61 Cr */
export const rupees = (amount: number) => {
	if (amount >= 1_00_00_000) return `₹${(amount / 1_00_00_000).toFixed(2)} Cr`
	if (amount >= 1_00_000) return `₹${(amount / 1_00_000).toFixed(2)} L`
	return `₹${Math.round(amount).toLocaleString('en-IN')}`
}

/** "↑ 8% vs last Friday", or what to say when there is nothing to compare with. */
export const change = (value: number, previous: number, against: string) => {
	if (!previous) {
		return { text: value ? `Nothing ${against}` : `None today or ${against}`, color: DESK.muted }
	}
	const percent = Math.round(((value - previous) / previous) * 100)
	if (percent === 0) return { text: `Same as ${against}`, color: DESK.muted }
	return {
		text: `${percent > 0 ? '↑' : '↓'} ${Math.abs(percent)}% vs ${against}`,
		color: percent > 0 ? DESK.success : DESK.danger,
	}
}

/** A date the server sends ("2026-11-07"), as a local day. */
export const localDay = (iso: string) => new Date(`${iso}T00:00:00`)

/** "Friday, 7 Nov" */
export const longDay = (date: Date) =>
	`${date.toLocaleDateString('en-GB', { weekday: 'long' })}, ${date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}`

export const plural = (count: number, one: string, many = `${one}s`) => `${count} ${count === 1 ? one : many}`

/** When a decision was made (the clinic's clock): "09:42" today, then "Yesterday", "Wed", "3 Nov". */
export const decisionTime = (at: string) => {
	const when = new Date(at)
	const midnight = new Date()
	midnight.setHours(0, 0, 0, 0)
	const daysAgo = Math.ceil((midnight.getTime() - when.getTime()) / 86_400_000)
	if (daysAgo <= 0) return when.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
	if (daysAgo === 1) return 'Yesterday'
	if (daysAgo < 7) return when.toLocaleDateString('en-GB', { weekday: 'short' })
	return when.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}
