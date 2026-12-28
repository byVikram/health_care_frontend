// src/features/admin/doctors/types.ts
import type {
	AccountState,
	CountTab,
	DocumentsState,
	PatientRef,
	PeopleSummary,
	RecordDocument,
} from '../shared/people/peopleTypes'

export interface DoctorRow {
	id: string
	name: string
	avatar: string | null
	speciality: string | null
	area: string | null
	consults: number
	cancelled: number
	no_shows: number
	prescription_rate: number | null
	speciality_median: number | null
	/** Far from the speciality's median prescription rate: for review only. */
	flag: 'below' | 'above' | null
	rating: number | null
	reviews: number
	documents: DocumentsState
	suspended: boolean
}

export interface DoctorsPageData {
	items: DoctorRow[]
	total: number
	summary: PeopleSummary
	areas: string[]
}

export interface DoctorRecord {
	id: string
	name: string
	avatar: string | null
	speciality: string | null
	experience_years: number | null
	area: string | null
	verified: boolean
	joined: string | null
	verified_on: string | null
	rating: number | null
	reviews: number
	visits: number
	cancellation_rate: number | null
	upcoming: number
	documents: RecordDocument[]
	account: AccountState
}

export interface DoctorAppointment {
	id: string
	mode: 'clinic_visit' | 'video_call'
	date: string
	start_time: string
	status: string
	follow_up: boolean
	fee: number | null
	patient: PatientRef
}

export interface DoctorAppointmentsData {
	items: DoctorAppointment[]
	total: number
	counts: Record<CountTab, number>
}

export interface DoctorPerformanceData {
	days: number
	consults: number
	clinic: number
	video: number
	cancelled_by_doctor: number
	cancelled_by_doctor_rate: number | null
	no_shows: number
	repeat_patients: number
	rating: number | null
	reviews: number
	medicines: { consults: number; rate: number | null }
	lab_tests: { consults: number; rate: number | null }
	referrals: { made: number; booked: number; rate: number | null }
}

export interface DoctorReview {
	id: string
	patient_name: string
	rating: number
	comment: string | null
	minutes_ago: number | null
	created_at: string
}
