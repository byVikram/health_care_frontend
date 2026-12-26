// src/features/admin/appointments/appointmentsService.ts
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import ApiService from '../../../services/apiService'
import type { Envelope } from '../shared/people/peopleTypes'
import type {
	AppointmentDetail,
	AppointmentListParams,
	AppointmentPage,
	AppointmentStats,
	CancelReason,
	ReschedulePayload,
} from './types'

export const listAppointments = async (params: AppointmentListParams = {}) => {
	const set = Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ''))
	const res = await ApiService.getWithParams<Envelope<AppointmentPage>>(API_ENDPOINTS.ADMIN.APPOINTMENTS, set)
	return res.data.data
}

export const getAppointmentStats = async () => {
	const res = await ApiService.get<Envelope<AppointmentStats>>(API_ENDPOINTS.ADMIN.APPOINTMENT_STATS)
	return res.data.data
}

export const getAppointment = async (id: string) => {
	const res = await ApiService.get<Envelope<AppointmentDetail>>(API_ENDPOINTS.ADMIN.APPOINTMENT(id))
	return res.data.data
}

export const cancelAppointment = async (id: string, reason: CancelReason) => {
	const res = await ApiService.post<Envelope<unknown>>(API_ENDPOINTS.ADMIN.CANCEL_APPOINTMENT(id), { reason })
	return res.data
}

export const rescheduleAppointment = async (id: string, payload: ReschedulePayload) => {
	const res = await ApiService.post<Envelope<unknown>>(API_ENDPOINTS.ADMIN.RESCHEDULE_APPOINTMENT(id), payload)
	return res.data
}
