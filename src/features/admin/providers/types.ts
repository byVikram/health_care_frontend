// src/features/admin/providers/types.ts
//
// Home-care (ancillary) providers: nurses, physiotherapists, care attendants.
import type {
	AccountState,
	CountTab,
	DocumentsState,
	PatientRef,
	PeopleSummary,
	RecordDocument,
} from '../shared/people/peopleTypes'

export interface ProviderRow {
	id: string
	name: string
	avatar: string | null
	speciality: string | null
	qualifications: string | null
	experience_years: number | null
	area: string | null
	visits: number
	rating: number | null
	reviews: number
	documents: DocumentsState
	suspended: boolean
}

export interface ProvidersPageData {
	items: ProviderRow[]
	total: number
	summary: PeopleSummary
	areas: string[]
}

export interface ProviderRecord {
	id: string
	name: string
	avatar: string | null
	speciality: string | null
	qualifications: string | null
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

export interface ProviderVisit {
	id: string
	order_id: string
	date: string | null
	start_time: string | null
	status: string
	service: string | null
	fee: number | null
	address_label: string | null
	patient: PatientRef | null
}

export interface ProviderVisitsData {
	items: ProviderVisit[]
	total: number
	counts: Record<CountTab, number>
}

export interface ProviderPerformanceData {
	days: number
	visits: number
	top_service: string | null
	offers: { received: number; accepted: number; declined_or_missed: number; acceptance_rate: number | null }
	cancelled_by_provider: number
	cancelled_by_provider_rate: number | null
	no_shows: number
	repeat_patients: number
	rating: number | null
	reviews: number
}
