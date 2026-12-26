// src/features/bookings/bookingsService.ts
import ApiService from '../../services/apiService'
import { API_ENDPOINTS } from '../../constants/apiUrls'
import type { BookingsCategoryFilter, BookingsPage } from './bookingsTypes'

type Envelope<T> = { success: boolean; message?: string; data: T }

/** One page of the signed-in patient's combined bookings list (their own and their family members'): every booking, open ones first, then closed ones. */
export const getMyBookings = async (params: {
	category?: BookingsCategoryFilter
	page?: number
	limit?: number
	/** Only this person's bookings: the public id of the account holder or of a family member (the server does the filtering). */
	patientId?: string
	/** Search text: the server keeps the bookings that mention it (title, kind, place, day, status, booking id, person). */
	q?: string
}): Promise<BookingsPage> => {
	const res = await ApiService.getWithParams<Envelope<BookingsPage>>(API_ENDPOINTS.PATIENT.BOOKINGS, {
		category: params.category ?? 'all',
		page: params.page ?? 1,
		limit: params.limit ?? 20,
		...(params.patientId ? { patient_id: params.patientId } : {}),
		...(params.q?.trim() ? { q: params.q.trim() } : {}),
	})
	return res.data.data
}
