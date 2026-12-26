// src/features/admin/patients/types.ts
import type { AccountState } from '../shared/people/peopleTypes'

export interface PatientRow {
	id: string
	name: string
	avatar: string | null
	phone: string | null
	city: string | null
	upcoming: number
	last_active_minutes_ago: number | null
	suspended: boolean
}

export interface PatientsPageData {
	items: PatientRow[]
	total: number
	summary: { total: number; joined_this_month: number; suspended: number; suspended_this_week: number }
	cities: string[]
}

export interface PatientRecord {
	id: string
	name: string
	avatar: string | null
	city: string | null
	joined: string | null
	last_active_minutes_ago: number | null
	upcoming: number
	personal: { gender: string | null; date_of_birth: string | null; age: number | null; blood_group: string | null }
	addresses: { label: string | null; address: string }[]
	family: { id: string; name: string; relation: string | null; age: number | null }[]
	account: AccountState
}

export interface PatientActivityItem {
	title: string
	by: string
	/** The patient did it themself. */
	own: boolean
	minutes_ago: number | null
	created_at: string
}
