// src/features/admin/shared/people/peopleService.ts
//
// Suspending an account and the support team's notes about a person.
import { API_ENDPOINTS } from '../../../../constants/apiUrls'
import ApiService from '../../../../services/apiService'
import type { Envelope, SupportNote, SuspensionReason } from './peopleTypes'

export interface SuspensionResult {
	user_id: string
	suspended: boolean
	cancelled_appointments: number
	released_visits: number
}

export const setSuspension = async (
	userId: string,
	body: { suspended: boolean; reason?: SuspensionReason; cancel_appointments?: boolean }
) => {
	const res = await ApiService.post<Envelope<SuspensionResult>>(API_ENDPOINTS.ADMIN.ACCOUNT_SUSPENSION(userId), body)
	return res.data.data
}

export const getSupportNotes = async (userId: string) => {
	const res = await ApiService.get<Envelope<SupportNote[]>>(API_ENDPOINTS.ADMIN.SUPPORT_NOTES(userId))
	return res.data.data
}

export const addSupportNote = async (userId: string, body: string) => {
	const res = await ApiService.post<Envelope<SupportNote>>(API_ENDPOINTS.ADMIN.SUPPORT_NOTES(userId), { body })
	return res.data.data
}
