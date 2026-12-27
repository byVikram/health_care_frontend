// The dashboard's data, as GET /api/admin/dashboard/overview sends it. A block the admin's role may not see is left out.
import type { TodayCounts } from '../shared/todayParts'
import type { ApplicantType, ApplicationStatus } from '../verification/verificationService'

export type AttentionCard =
	| { key: 'applications_overdue'; count: number; hours: number; unassigned: number }
	| { key: 'moderation'; count: number; questions: number; reviews: number; comments: number }
	| { key: 'new_applications'; count: number; doctors: number; ancillary: number }
	| { key: 'visit_escalations'; count: number }
	| { key: 'orders_attention'; count: number; lab: number; pharmacy: number }

export interface OrderPipeline {
	total: number
	/** Orders going ahead, by step; in the order the server sends them. */
	steps: Record<string, number>
	attention: number
	cancelled: number
}

export interface DashboardToday {
	date: string
	consults?: TodayCounts
	visits?: TodayCounts
	lab?: OrderPipeline
	pharmacy?: OrderPipeline
}

export type BookingLine = 'consults' | 'visits' | 'lab' | 'pharmacy'

export interface BookedValue {
	compared_with: string
	total: number
	previous_total: number
	lines: { key: BookingLine; value: number; previous: number }[]
}

export interface OfficerApplication {
	type: ApplicantType
	id: string
	name: string
	role: string
	speciality: string | null
	city: string | null
	waiting_hours: number
	documents_total: number
	documents_verified: number
	status: ApplicationStatus
	/** Documents the applicant was asked to send again and has not. */
	asked_for: string[]
	/** Set when they have sent some since being asked. */
	reuploaded: { documents: string[]; hours_ago: number } | null
}

export type Outcome = 'approved' | 'sent_back' | 'rejected'

export interface OfficerDashboard {
	waiting_too_long: { hours: number; count: number; oldest: { name: string; waiting_hours: number } | null }
	unassigned: { count: number; oldest: { type: ApplicantType; id: string } | null }
	ready: OfficerApplication[]
	waiting: OfficerApplication[]
	recent: { id: string; outcome: Outcome; name: string; detail: string; at: string }[]
	week: ({ date: string } & Record<Outcome, number>)[]
}

export interface DashboardOverview {
	attention: AttentionCard[]
	today: DashboardToday
	/** Only for those who may see money. */
	value: BookedValue | null
}

export interface ShareCount {
	label: string
	count: number
}

export interface TopProfessional {
	id: string
	name: string
	/** Speciality, or what kind of provider. */
	about: string | null
	area: string | null
	rating: number | null
	count: number
}

export interface InsightsWeek extends Record<BookingLine, number> {
	week: string
	patients: number
	doctors: number
	providers: number
	applications: number
}

export interface Funnel {
	applied: number
	in_review: number
	approved: number
	rejected: number
}

export interface TeamMember {
	id: string
	name: string
	role: string
	group: 'verification' | 'moderation' | 'operations' | null
	handled: number
	/** What `handled` counts: "applications" or "changes". */
	unit: string
	/** Null where the role's work has no such thing. */
	sent_back: number | null
	open: number | null
	overdue: number | null
	overdue_hours: number
}

export interface Insights {
	range: { from: string; to: string }
	totals: Record<BookingLine | 'booked_value', number> & { cancellation_rate: number | null }
	value_by_line: Record<BookingLine, number>
	weeks: InsightsWeek[]
	cancellations: {
		count: number
		of: number
		who: { key: 'patient' | 'doctor' | 'provider' | 'admin' | 'automatic'; count: number }[]
		reasons: { reason: string; count: number }[]
	}
	returning: { bookings: number; returning: number }
	prescriptions: Record<'medicines' | 'lab', { prescriptions: number; ordered: number; value: number }>
	ratings: { count: number; average: number | null; stars: { stars: number; count: number }[] }
	top_doctors: TopProfessional[]
	top_providers: TopProfessional[]
	signups: Record<'patients' | 'doctors' | 'providers' | 'applications', number>
	applications: Record<'doctor' | 'ancillary', Funnel>
	active: Record<'doctors' | 'providers', { active: number; approved: number }>
	new_by_speciality: ShareCount[]
	new_by_role: ShareCount[]
	team: TeamMember[]
}
