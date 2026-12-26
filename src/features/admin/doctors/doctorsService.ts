// src/features/admin/doctors/doctorsService.ts
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import ApiService from '../../../services/apiService'
import type { CountTab, Envelope, WhenFilter } from '../shared/people/peopleTypes'
import type {
	DoctorAppointmentsData,
	DoctorPerformanceData,
	DoctorRecord,
	DoctorReview,
	DoctorsPageData,
} from './types'

export const getDoctors = async (params: Record<string, unknown>) => {
	const res = await ApiService.getWithParams<Envelope<DoctorsPageData>>(API_ENDPOINTS.ADMIN.DOCTORS, params)
	return res.data.data
}

export const getDoctorRecord = async (id: string) => {
	const res = await ApiService.get<Envelope<DoctorRecord>>(API_ENDPOINTS.ADMIN.DOCTOR_RECORD(id))
	return res.data.data
}

export interface AppointmentParams {
	tab: CountTab
	q?: string
	mode?: string
	when?: WhenFilter
	page: number
	page_size: number
}

export const getDoctorAppointments = async (id: string, params: AppointmentParams) => {
	const res = await ApiService.getWithParams<Envelope<DoctorAppointmentsData>>(
		API_ENDPOINTS.ADMIN.DOCTOR_APPOINTMENTS(id),
		{ ...params, q: params.q || undefined, mode: params.mode || undefined, when: params.when || undefined }
	)
	return res.data.data
}

export const getDoctorPerformance = async (id: string) => {
	const res = await ApiService.get<Envelope<DoctorPerformanceData>>(API_ENDPOINTS.ADMIN.DOCTOR_PERFORMANCE(id))
	return res.data.data
}

export const getDoctorReviews = async (id: string, page: number, pageSize: number) => {
	const res = await ApiService.getWithParams<Envelope<{ items: DoctorReview[]; total: number }>>(
		API_ENDPOINTS.ADMIN.DOCTOR_REVIEWS(id),
		{ page, page_size: pageSize }
	)
	return res.data.data
}
