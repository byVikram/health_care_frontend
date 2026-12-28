// src/features/admin/shared/people/peopleTypes.ts
//
// What the Doctors, Ancillary providers and Patients pages share.

export interface Envelope<T> {
	success: boolean
	data: T
	message?: string
}

export type DocumentsState = 'valid' | 'reupload' | 'rejected' | 'pending' | 'none'

export type SuspensionReason = 'documents_invalid' | 'patient_complaints' | 'fraud' | 'requested_break' | 'other'

export interface AccountState {
	user_id: string
	email: string | null
	phone: string | null
	suspended: boolean
	/** The reason as words. */
	suspension_reason: string | null
	suspended_minutes_ago: number | null
}

export interface RecordDocument {
	id: string
	name: string
	status: 'pending' | 'approved' | 'rejected' | 'reupload'
	changed_at: string | null
}

export interface SupportNote {
	id: string
	body: string
	author: string
	minutes_ago: number | null
	created_at: string
}

export interface PeopleSummary {
	active: number
	reupload: number
	suspended: number
}

export interface PatientRef {
	id: string
	name: string
	age: number | null
	gender: string | null
}

export type CountTab = 'all' | 'upcoming' | 'completed' | 'cancelled' | 'no_show'

export type WhenFilter = '' | 'today' | 'next7' | 'last30'
