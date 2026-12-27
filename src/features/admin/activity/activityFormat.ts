// How one audit row reads. A row about a person carries no name and no values: only what kind of record it was.
import { ADMIN_ROLE_NAMES } from '../../../constants/constants'
import { ROUTES } from '../../../constants/routes'
import type { OperationalLogItem } from '../adminService'

const ACTOR_NAMES: Record<string, string> = {
	patient: 'Patient',
	doctor: 'Doctor',
	provider: 'Home-care provider',
	admin: 'Admin',
	system: 'System',
	other: 'Other role',
}

const KIND_NAMES: Record<string, string> = {
	patient: 'Patient',
	doctor: 'Doctor',
	provider: 'Provider',
	admin: 'Admin',
	account: 'Account',
}

const RECORD_ROUTES: Record<string, string> = {
	patient: ROUTES.ADMIN.PATIENT,
	doctor: ROUTES.ADMIN.DOCTOR,
	provider: ROUTES.ADMIN.PROVIDER,
}

export const actorName = (row: OperationalLogItem) =>
	row.admin_name || ACTOR_NAMES[row.actor_role ?? 'admin'] || String(row.actor_role)

export const actorRoleName = (row: OperationalLogItem) =>
	row.admin_role ? (ADMIN_ROLE_NAMES[row.admin_role] ?? row.admin_role) : row.actor_deleted ? 'Deleted account' : ''

/** An action the server has no words for comes back as its raw name: shown as a sentence. */
export const actionText = (row: { action: string; action_label?: string }) => {
	if (row.action_label && !row.action_label.includes('.')) return row.action_label
	const text = row.action.replace(/[._]/g, ' ').trim()
	return text.charAt(0).toUpperCase() + text.slice(1)
}

export const targetText = (row: {
	target_ref?: string | null
	target_name?: string | null
	subject_kind?: string | null
	target_type?: string | null
}) => row.target_ref || row.target_name || (row.subject_kind ? KIND_NAMES[row.subject_kind] : row.target_type) || '—'

/** The page that shows what the row is about, when there is one. */
export const targetPath = (row: OperationalLogItem) => {
	if (row.subject_kind === 'admin') return ROUTES.ADMIN.ADMINS
	const route = row.subject_kind ? RECORD_ROUTES[row.subject_kind] : undefined
	return route && row.subject_record_id ? route.replace(':id', row.subject_record_id) : null
}

export const detailText = (row: OperationalLogItem) =>
	[row.state_change, row.notes].filter(Boolean).join(' · ') ||
	(row.changed_fields?.length ? `changed: ${row.changed_fields.join(', ')}` : '')

export const whenParts = (iso: string) => {
	const at = new Date(iso)
	const today = new Date()
	const yesterday = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 1)
	const day =
		at.toDateString() === today.toDateString()
			? 'Today'
			: at.toDateString() === yesterday.toDateString()
				? 'Yesterday'
				: at.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
	const time = at.toLocaleTimeString('en-IN', {
		hour: '2-digit',
		minute: '2-digit',
		second: '2-digit',
		hour12: false,
	})
	return { day, time }
}
