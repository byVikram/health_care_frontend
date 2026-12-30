// src/features/admin/verification/verificationService.ts
//
// The verification queue and one application. The verdicts and the single-document review are in ../adminService.
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import ApiService from '../../../services/apiService'

export type ApplicantType = 'doctor' | 'ancillary' | 'icu'
export type ApplicationStatus = 'pending' | 'in_review' | 'changes_requested' | 'rejected' | 'approved'
export type DocumentStatus = 'pending' | 'approved' | 'rejected' | 'reupload'

export interface QueueRow {
	type: ApplicantType
	id: string
	name: string
	role: string
	speciality: string | null
	registration_number: string | null
	city: string | null
	submitted_at: string
	waiting_hours: number
	documents_total: number
	documents_verified: number
	status: ApplicationStatus
	assigned_to: { id: string; name: string } | null
}

export interface QueuePage {
	items: QueueRow[]
	total: number
	/** Counts behind the quick filters. */
	quick: { all: number; mine: number; unassigned: number }
	/** Applications waiting, per tab. */
	tabs: Record<ApplicantType, number>
	specialities: string[]
}

export interface VerificationSummary {
	pending: { total: number; doctor: number; ancillary: number; icu: number }
	unassigned: { total: number; oldest_waiting_hours: number }
	overdue: { total: number; hours: number }
	approved_this_week: number
	rejected_this_week: number
}

export interface Officer {
	id: string
	name: string
	/** Applications they have waiting. */
	open: number
}

export interface ApplicationDocument {
	document_type: string
	document_id: string | null
	name: string
	url: string | null
	file_type: 'image' | 'pdf'
	file_name: string | null
	/** Null once the file or its review has changed: the upload time is no longer known. */
	uploaded_hours_ago: number | null
	status: DocumentStatus
}

export interface HistoryEntry {
	id: string
	by: string
	/** True for the signed-in admin's own actions. */
	by_me: boolean
	action: string
	document_id: string | null
	issue_tags: string[]
	note: string | null
	at: string
	hours_ago: number
}

export interface Application extends QueueRow {
	email: string | null
	contact_number: string | null
	photo_url: string | null
	gender: string | null
	date_of_birth: string | null
	languages: string[]
	about: string | null
	experience_years: number | null
	qualifications: {
		id: string | null
		qualification: string | null
		specialization: string | null
		institution: string | null
		year_of_passing: number | null
	}[]
	/** Doctors: where they consult. */
	practice: { name: string; address: string | null; fee: number | null; video_fee: number | null }[]
	/** Home care: what they do and how far they go. ICU: the hospital. */
	work: {
		capabilities?: string[]
		radius_km?: number | null
		hospital?: {
			hospital_type: string | null
			address: string | null
			helpdesk_number: string | null
			alternate_number: string | null
			latitude: number | null
			longitude: number | null
			is_complete: boolean
			registration_number: string | null
			registration_expires_on: string | null
		}
	}
	documents: ApplicationDocument[]
	register: { number: string | null; matched: boolean; matched_by: string | null; matched_at: string | null }
	history: HistoryEntry[]
}

export interface QueueParams {
	type: ApplicantType
	status?: string
	speciality?: string
	q?: string
	assigned?: string
	overdue?: boolean
	sort?: string
	order?: string
	page: number
	page_size: number
}

interface Envelope<T> {
	success: boolean
	message?: string
	data: T
}

export const getVerificationQueue = async (params: QueueParams) => {
	const res = await ApiService.getWithParams<Envelope<QueuePage>>(API_ENDPOINTS.ADMIN.VERIFICATION_QUEUE, {
		...params,
	})
	return res.data.data
}

export const getVerificationSummary = async () => {
	const res = await ApiService.get<Envelope<VerificationSummary>>(API_ENDPOINTS.ADMIN.VERIFICATION_SUMMARY)
	return res.data.data
}

export const getApplication = async (type: ApplicantType, id: string) => {
	const res = await ApiService.get<Envelope<Application>>(API_ENDPOINTS.ADMIN.VERIFICATION_APPLICATION(type, id))
	return res.data.data
}

export const claimApplication = async (type: ApplicantType, id: string) => {
	const res = await ApiService.post<Envelope<{ id: string }>>(API_ENDPOINTS.ADMIN.VERIFICATION_CLAIM, {
		target_type: type,
		target_id: id,
	})
	return res.data
}

export const unassignApplications = async (type: ApplicantType, ids: string[]) => {
	const res = await ApiService.post<Envelope<{ ids: string[] }>>(API_ENDPOINTS.ADMIN.VERIFICATION_UNASSIGN, {
		target_type: type,
		target_ids: ids,
	})
	return res.data
}

export const setRegisterMatch = async (type: ApplicantType, id: string, matched: boolean) => {
	const res = await ApiService.post<Envelope<Application['register']>>(
		API_ENDPOINTS.ADMIN.VERIFICATION_REGISTER_MATCH,
		{ target_type: type, target_id: id, matched }
	)
	return res.data.data
}

export const getOfficers = async () => {
	const res = await ApiService.get<Envelope<Officer[]>>(API_ENDPOINTS.ADMIN.VERIFICATION_OFFICERS)
	return res.data.data
}
