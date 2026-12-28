// src/features/admin/appointments/appointmentFormat.ts
import type { DeskTone } from '../../../styles/deskTokens'

export const APPOINTMENT_STATUS: Record<string, { label: string; tone: DeskTone }> = {
	pending: { label: 'Pending', tone: 'wait' },
	confirmed: { label: 'Confirmed', tone: 'ok' },
	rescheduled: { label: 'Rescheduled', tone: 'move' },
	reschedule_required: { label: 'Needs a new time', tone: 'wait' },
	checked_in: { label: 'Checked in', tone: 'ok' },
	completed: { label: 'Completed', tone: 'ok' },
	cancelled: { label: 'Cancelled', tone: 'bad' },
	no_show: { label: 'No-show', tone: 'bad' },
	not_arrived: { label: 'Not arrived', tone: 'wait' },
}

export const statusOf = (status: string) => APPOINTMENT_STATUS[status] ?? { label: status, tone: 'done' as DeskTone }

/** A Date as "2026-12-31" on this browser's calendar (toISOString would give the day before in India). */
export const dateKey = (date: Date) =>
	`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

/** "Dr. Asha Rao": some accounts already carry the title in the name. */
export const doctorName = (name: string | null | undefined) =>
	!name ? '—' : /^dr\b/i.test(name.trim()) ? name.trim() : `Dr. ${name.trim()}`
