// src/features/admin/shared/people/peopleFormat.ts
//
// How the people pages word things.
import type { DeskTone } from '../../../../styles/deskTokens'
import type { DocumentsState, RecordDocument } from './peopleTypes'

/** "12 min ago", "3 hrs ago", "Yesterday", "5 days ago"; `never` when there is no time. */
export const minutesAgoText = (minutes: number | null | undefined, never = 'Never') => {
	if (minutes === null || minutes === undefined) return never
	if (minutes < 1) return 'Just now'
	if (minutes < 60) return `${minutes} min ago`
	const hours = Math.floor(minutes / 60)
	if (hours < 24) return `${hours} ${hours === 1 ? 'hr' : 'hrs'} ago`
	const days = Math.floor(hours / 24)
	return days === 1 ? 'Yesterday' : `${days} days ago`
}

/**
 * When something happened, on this browser's clock: "Today · 9:36 AM", "28 Oct" (with the time when asked). Worked out from
 * how long ago it was, so the server's time zone does not matter.
 */
export const whenText = (minutesAgo: number | null | undefined, withTime = false) => {
	if (minutesAgo === null || minutesAgo === undefined) return ''
	const at = new Date(Date.now() - minutesAgo * 60_000)
	const now = new Date()
	const time = at.toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true }).toUpperCase()
	if (at.toDateString() === now.toDateString()) return `Today · ${time}`
	const day = at.toLocaleDateString('en-IN', {
		day: 'numeric',
		month: 'short',
		...(at.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
	})
	return withTime ? `${day} · ${time}` : day
}

export const monthYear = (value: string | null | undefined) =>
	value ? new Date(value).toLocaleDateString('en-IN', { month: 'short', year: 'numeric' }) : null

/** "Today", else "Mon 9 Nov" (with the year when it is not this one). */
export const dayText = (value: string | null | undefined) => {
	if (!value) return '—'
	const date = new Date(`${value.slice(0, 10)}T00:00:00`)
	const now = new Date()
	if (date.toDateString() === now.toDateString()) return 'Today'
	return date.toLocaleDateString('en-IN', {
		weekday: 'short',
		day: 'numeric',
		month: 'short',
		...(date.getFullYear() === now.getFullYear() ? {} : { year: 'numeric' }),
	})
}

/** "14:30:00" -> "2:30 PM". */
export const clockText = (value: string | null | undefined) => {
	if (!value) return ''
	const [hours, minutes] = value.split(':').map(Number)
	return `${hours % 12 || 12}:${String(minutes).padStart(2, '0')} ${hours < 12 ? 'AM' : 'PM'}`
}

export const rupees = (value: number | null | undefined) =>
	value === null || value === undefined ? '—' : `₹${value.toLocaleString('en-IN')}`

export const percentText = (value: number | null | undefined) =>
	value === null || value === undefined ? '—' : `${value}%`

/** "1 review", "12 reviews". */
export const reviewsText = (count: number) => `${count} ${count === 1 ? 'review' : 'reviews'}`

/** "71 M", "34 F", "—". */
export const ageGender = (age: number | null | undefined, gender: string | null | undefined) =>
	[age ?? '', gender ? gender[0].toUpperCase() : ''].join(' ').trim() || '—'

/** A booking id as the lists show it: whole when it is a short one (XXXX-XXXX-XXXX), else its start, which the search accepts. */
export const shortId = (id: string) => (id.length <= 14 ? id : id.slice(0, 8).toUpperCase())

export const DOCUMENTS_STATE: Record<DocumentsState, { label: string; tone: DeskTone }> = {
	valid: { label: 'Valid', tone: 'ok' },
	reupload: { label: 'Re-upload asked', tone: 'wait' },
	rejected: { label: 'Rejected', tone: 'bad' },
	pending: { label: 'Pending', tone: 'wait' },
	none: { label: 'None', tone: 'quiet' },
}

export const DOCUMENT_STATUS: Record<RecordDocument['status'], { label: string; note: string; tone: DeskTone }> = {
	approved: { label: 'Valid', note: 'Verified', tone: 'ok' },
	pending: { label: 'Pending', note: 'Uploaded', tone: 'wait' },
	reupload: { label: 'Re-upload asked', note: 'Asked', tone: 'wait' },
	rejected: { label: 'Rejected', note: 'Rejected', tone: 'bad' },
}

/** The status of a consult or a home visit. */
export const bookingStatus = (status: string): { label: string; tone: DeskTone } => {
	const key = status.toLowerCase()
	const label = key.charAt(0).toUpperCase() + key.slice(1).replace(/_/g, ' ')
	if (key === 'completed') return { label, tone: 'ok' }
	if (key === 'cancelled') return { label, tone: 'bad' }
	if (key === 'no_show' || key === 'no-show') return { label: 'No-show', tone: 'wait' }
	if (key === 'missed') return { label, tone: 'wait' }
	return { label, tone: 'move' }
}
