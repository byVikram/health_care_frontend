// src/features/admin/ancillary-visits/types.ts
export type VisitState =
	| 'finding'
	| 'scheduled'
	| 'accepted'
	| 'late'
	| 'on_the_way'
	| 'arrived'
	| 'in_progress'
	| 'completed'
	| 'cancelled'
	| 'no_show'
	| 'unassigned'

export interface VisitItem {
	visit_id: string
	/** The booking the visit belongs to (a booking can have several visits). */
	request_id: string
	service: string
	specialty: string | null
	patient_id: string | null
	patient_name: string | null
	provider_id: string | null
	provider_name: string | null
	area: string | null
	date: string | null
	start_time: string | null
	end_time: string | null
	/** For a "come now" visit, which has no booked time. */
	requested_minutes_ago: number | null
	/** "HH:MM" on the clinic's clock. */
	started_at_time: string | null
	state: VisitState
	state_label: string
	minutes_late: number | null
	amount: number | null
}

export interface VisitDetail extends VisitItem {
	booking_type: 'INSTANT' | 'SCHEDULED'
	patient_age: number | null
	patient_gender: string | null
	patient_phone: string | null
	provider_phone: string | null
	visit_number: number
	visit_count: number
	timeline: { label: string; minutes_ago: number | null }[]
	issues: { reason: string; open: boolean; minutes_ago: number | null }[]
	can_reschedule: boolean
	can_cancel_booking: boolean
}

export interface VisitPage {
	items: VisitItem[]
	total: number
	page: number
	page_size: number
}

export interface VisitStats {
	live: { total: number; by_specialty: { label: string; count: number }[] }
	awaiting: { total: number; oldest_minutes: number | null }
	today: { total: number; completed: number; in_progress: number; upcoming: number; cancelled: number }
	escalations: number
	specialties: { id: string; label: string }[]
}

export interface Escalation {
	kind: 'issue' | 'late' | 'running_late' | 'unaccepted' | 'unassigned'
	tone: 'warn' | 'danger'
	visit_id: string
	booking_id: string
	patient_name: string | null
	provider_name: string | null
	title: string
	text: string
}

export interface VisitListParams {
	q?: string
	specialty_id?: string
	state?: string
	date_from?: string
	date_to?: string
	sort?: string
	order?: string
	page?: number
	page_size?: number
}
