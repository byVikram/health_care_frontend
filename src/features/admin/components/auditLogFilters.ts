// src/features/admin/components/auditLogFilters.ts
//
// The filters of the audit screen and how they become the query the server understands (pure code, no component).
import type { OperationalLogListParams } from '../adminService'

export type AuditSubjectKind = 'user' | 'patient'

export interface AuditFilters {
	actorRole: string
	eventType: string
	outcome: string
	subjectKind: AuditSubjectKind
	subjectId: string
}

/** An empty value means "the server default": admins' changes only. */
export const DEFAULT_AUDIT_FILTERS: AuditFilters = {
	actorRole: '',
	eventType: '',
	outcome: '',
	subjectKind: 'user',
	subjectId: '',
}

export const auditFiltersAreDefault = (f: AuditFilters) =>
	!f.actorRole && !f.eventType && !f.outcome && !f.subjectId.trim()

/** The filters as the query the server understands (an empty value is left out so the server default applies). */
export const auditFilterParams = (
	f: AuditFilters
): Pick<OperationalLogListParams, 'actorRole' | 'eventType' | 'outcome' | 'subjectUserId' | 'subjectPatientId'> => {
	const id = f.subjectId.trim()
	return {
		actorRole: f.actorRole || undefined,
		eventType: f.eventType || undefined,
		outcome: f.outcome || undefined,
		subjectUserId: id && f.subjectKind === 'user' ? id : undefined,
		subjectPatientId: id && f.subjectKind === 'patient' ? id : undefined,
	}
}
