// src/features/admin/ancillary-visits/careVisitsService.ts
//
// Home visits in the admin console. Cancelling and assigning a provider work on the whole booking.
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import ApiService from '../../../services/apiService'
import type { Envelope } from '../shared/people/peopleTypes'
import type { Escalation, VisitDetail, VisitListParams, VisitPage, VisitStats } from './types'

export const listVisits = async (params: VisitListParams = {}) => {
	const set = Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ''))
	const res = await ApiService.getWithParams<Envelope<VisitPage>>(API_ENDPOINTS.ADMIN.CARE_VISITS, set)
	return res.data.data
}

export const getVisitStats = async () => {
	const res = await ApiService.get<Envelope<VisitStats>>(API_ENDPOINTS.ADMIN.CARE_VISIT_STATS)
	return res.data.data
}

export const getEscalations = async () => {
	const res = await ApiService.get<Envelope<Escalation[]>>(API_ENDPOINTS.ADMIN.CARE_VISIT_ESCALATIONS)
	return res.data.data
}

export const getVisit = async (visitId: string) => {
	const res = await ApiService.get<Envelope<VisitDetail>>(API_ENDPOINTS.ADMIN.CARE_VISIT(visitId))
	return res.data.data
}

export const rescheduleVisit = async (visitId: string, body: { date: string; start_time: string }) => {
	const res = await ApiService.post<Envelope<{ released: number }>>(
		API_ENDPOINTS.ADMIN.RESCHEDULE_CARE_VISIT(visitId),
		body
	)
	return res.data.data
}

export const cancelCareBooking = async (requestId: string, reason: string) => {
	const res = await ApiService.post<Envelope<unknown>>(API_ENDPOINTS.ADMIN.CANCEL_ANCILLARY_REQUEST(requestId), {
		reason,
	})
	return res.data
}
