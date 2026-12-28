// src/features/admin/verification/verificationFormat.ts
//
// How the queue and the application page word things.
import type { ApplicationDocument, ApplicationStatus, HistoryEntry } from './verificationService'

export const APPLICATION_STATUS: Record<ApplicationStatus, { label: string; bg: string; fg: string }> = {
	pending: { label: 'Pending', bg: '#FDF1DC', fg: '#8A5300' },
	in_review: { label: 'In review', bg: '#E3EFEF', fg: '#2B6F71' },
	changes_requested: { label: 'Changes requested', bg: '#F0F3F3', fg: '#5B6B6E' },
	approved: { label: 'Approved', bg: '#E6F4EC', fg: '#1E7A4E' },
	rejected: { label: 'Rejected', bg: '#FDECEA', fg: '#B42318' },
}

/** "5 hrs", "2d 3h". */
export const waitingText = (hours: number) =>
	hours < 24 ? `${hours} ${hours === 1 ? 'hr' : 'hrs'}` : `${Math.floor(hours / 24)}d ${hours % 24}h`

export const initialsOf = (name: string) =>
	name
		.replace(/^(dr|mr|mrs|ms)\.?\s+/i, '')
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => part[0].toUpperCase())
		.join('')

export const dateText = (value: string, withTime = false) =>
	new Date(value).toLocaleString('en-IN', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
		...(withTime ? { hour: 'numeric', minute: '2-digit' } : {}),
	})

export const agoText = (hours: number) => (hours < 1 ? 'Just now' : `${waitingText(hours)} ago`)

export const ageOf = (dateOfBirth: string) => {
	const born = new Date(dateOfBirth)
	const now = new Date()
	const hadBirthday =
		now.getMonth() > born.getMonth() || (now.getMonth() === born.getMonth() && now.getDate() >= born.getDate())
	return now.getFullYear() - born.getFullYear() - (hadBirthday ? 0 : 1)
}

const ACTIONS: Record<string, string> = {
	application_submitted: 'submitted the application',
	documents_uploaded: 'uploaded',
	assigned: 'assigned the application to',
	picked_up: 'picked up the application',
	unassigned: 'unassigned the application',
	verification_completed: 'approved the application',
	verification_rejected: 'rejected the application',
	verification_changes_requested: 'asked for documents again',
	register_matched: 'matched the registration with the council register',
	register_unmatched: 'removed the register match',
}

const DECISION: Record<string, string> = {
	verified: 'verified',
	requires_reupload: 'asked to re-upload',
	rejected: 'rejected',
	pending: 'undid the decision on',
}

/** What follows the person's name in a history line. */
export const historyText = (entry: HistoryEntry, documents: ApplicationDocument[]) => {
	if (entry.action === 'documents_uploaded') {
		return `uploaded ${entry.note} ${entry.note === '1' ? 'document' : 'documents'}`
	}
	if (entry.action === 'assigned') return `${ACTIONS.assigned} ${entry.note ?? 'an officer'}`
	if (ACTIONS[entry.action]) return ACTIONS[entry.action]
	const [kind, ...rest] = entry.action.split('_')
	const decision = DECISION[rest.join('_')]
	if (!decision) return entry.action.replace(/_/g, ' ')
	const document = documents.find((d) => d.document_type === kind && d.document_id === entry.document_id)
	return `${decision} ${document?.name ?? `the ${kind} document`}`
}

/** The dot beside a history line. */
export const historyTone = (action: string) => {
	if (action.endsWith('_verified') || action === 'verification_completed' || action === 'register_matched')
		return '#1E7A4E'
	if (action.endsWith('_rejected')) return '#B42318'
	if (action.endsWith('_requires_reupload') || action === 'verification_changes_requested') return '#8A5300'
	if (action === 'assigned' || action === 'picked_up') return '#2B6F71'
	return '#A3B0B2'
}
