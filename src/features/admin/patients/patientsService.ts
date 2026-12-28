// src/features/admin/patients/patientsService.ts
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import ApiService from '../../../services/apiService'
import type { BookingsPage } from '../../bookings/bookingsTypes'
import type { Envelope } from '../shared/people/peopleTypes'
import type { PatientActivityItem, PatientRecord, PatientsPageData } from './types'

export const getPatients = async (params: Record<string, unknown>) => {
	const res = await ApiService.getWithParams<Envelope<PatientsPageData>>(API_ENDPOINTS.ADMIN.PATIENTS, params)
	return res.data.data
}

export const getPatientRecord = async (id: string) => {
	const res = await ApiService.get<Envelope<PatientRecord>>(API_ENDPOINTS.ADMIN.PATIENT_RECORD(id))
	return res.data.data
}

export const getPatientBookings = async (
	id: string,
	params: { when?: 'upcoming' | 'past'; page: number; limit: number }
) => {
	const res = await ApiService.getWithParams<Envelope<BookingsPage>>(API_ENDPOINTS.ADMIN.PATIENT_BOOKINGS(id), params)
	return res.data.data
}

export const getPatientActivity = async (id: string, page: number, pageSize: number) => {
	const res = await ApiService.getWithParams<Envelope<{ items: PatientActivityItem[]; total: number }>>(
		API_ENDPOINTS.ADMIN.PATIENT_ACTIVITY(id),
		{ page, page_size: pageSize }
	)
	return res.data.data
}
