// ICU care: the partner's own hospital (details, documents, free beds) and the hospitals patients can see.
// The same API as the mobile app (backend app/icu).

import ApiService from './apiService'
import { API_ENDPOINTS } from '../constants/apiUrls'

export type BedType = 'general' | 'cardiac' | 'neonatal' | 'paediatric' | 'hdu' | 'isolation'
export type HospitalType = 'multispeciality' | 'heart' | 'children' | 'general'

export type BedCount = { type: BedType; free: number }

export type IcuHospital = {
	id: string
	name: string
	hospital_type: HospitalType | null
	photo_url: string | null
	helpdesk_number: string | null
	alternate_number: string | null
	address: string | null
	area: string | null
	city: string | null
	state: string | null
	pincode: string | null
	latitude: number | null
	longitude: number | null
	beds: BedCount[]
	total_free: number
	ventilators_free: number
	accepting_admissions: boolean
	updated_minutes_ago: number | null
	distance_km: number | null
}

export type IcuDocumentType =
	'hospital_registration' | 'hfr_id' | 'photo_id' | 'authorisation_letter' | 'ownership_proof'

export type IcuDocument = {
	type: IcuDocumentType
	name: string
	uploaded: boolean
	status: string | null
	file_name: string | null
	url: string | null
}

export type MyIcuHospital = IcuHospital & {
	is_complete: boolean
	verification_status: 'approved' | 'pending' | 'rejected' | 'changes_requested'
	is_listed: boolean
	documents: IcuDocument[]
	bed_reminders_enabled: boolean
	registration_number: string | null
	/** YYYY-MM-DD */
	registration_expires_on: string | null
}

export type HospitalDetails = {
	name: string
	hospital_type: HospitalType
	helpdesk_number: string
	alternate_number: string | null
	address: string
	area: string
	city: string
	state: string
	pincode: string
	latitude: number
	longitude: number
}

export type AvailabilityPayload = {
	beds: Record<BedType, number>
	ventilators_free: number
	accepting_admissions: boolean
}

type Envelope<T> = { data: T; meta?: { total: number; pages: number } }

// the pages show their own errors
const quiet = { suppressErrorToast: true }

export const fetchMyIcuHospital = async (): Promise<MyIcuHospital> =>
	(await ApiService.get<Envelope<MyIcuHospital>>(API_ENDPOINTS.ICU.ME, quiet)).data.data

export const saveMyIcuHospital = async (details: HospitalDetails): Promise<MyIcuHospital> =>
	(await ApiService.put<Envelope<MyIcuHospital>>(API_ENDPOINTS.ICU.MY_HOSPITAL, details, quiet)).data.data

export const saveIcuAvailability = async (payload: AvailabilityPayload): Promise<MyIcuHospital> =>
	(await ApiService.put<Envelope<MyIcuHospital>>(API_ENDPOINTS.ICU.MY_AVAILABILITY, payload, quiet)).data.data

export const saveIcuRegistration = async (number: string, expiresOn: string): Promise<MyIcuHospital> =>
	(
		await ApiService.put<Envelope<MyIcuHospital>>(
			API_ENDPOINTS.ICU.MY_REGISTRATION,
			{ registration_number: number, registration_expires_on: expiresOn },
			quiet
		)
	).data.data

export const saveIcuBedReminders = async (enabled: boolean): Promise<MyIcuHospital> =>
	(
		await ApiService.put<Envelope<MyIcuHospital>>(
			API_ENDPOINTS.ICU.MY_REMINDERS,
			{ bed_reminders_enabled: enabled },
			quiet
		)
	).data.data

export const uploadIcuDocument = async (type: IcuDocumentType, file: File): Promise<MyIcuHospital> => {
	const form = new FormData()
	form.append('document_type', type)
	form.append('file', file)
	return (await ApiService.post<Envelope<MyIcuHospital>>(API_ENDPOINTS.ICU.MY_DOCUMENTS, form, quiet)).data.data
}

export type HospitalQuery = {
	search?: string
	lat?: number | null
	lng?: number | null
	radiusKm?: number | null
}

/**
 * Every hospital that matches the search and the distance, nearest first. The bed type and admission filters, their counts and
 * the other sort orders are worked out on the page, which needs the whole list for them (a city has a few dozen at most).
 */
export const fetchIcuHospitals = async (query: HospitalQuery): Promise<IcuHospital[]> => {
	const params: Record<string, unknown> = { limit: 50 }
	if (query.search?.trim()) params.search = query.search.trim()
	if (query.lat != null && query.lng != null) {
		params.lat = query.lat
		params.lng = query.lng
		if (query.radiusKm) params.radius_km = query.radiusKm
	}
	const all: IcuHospital[] = []
	let page = 1
	let pages = 1
	do {
		const res = await ApiService.getWithParams<Envelope<IcuHospital[]>>(
			API_ENDPOINTS.ICU.HOSPITALS,
			{ ...params, page },
			quiet
		)
		all.push(...res.data.data)
		pages = res.data.meta?.pages ?? 1
		page += 1
	} while (page <= pages && page <= 10)
	return all
}

export const fetchIcuHospital = async (id: string, lat?: number | null, lng?: number | null): Promise<IcuHospital> => {
	const at = lat != null && lng != null ? { lat, lng } : {}
	return (await ApiService.getWithParams<Envelope<IcuHospital>>(API_ENDPOINTS.ICU.HOSPITAL(id), at, quiet)).data.data
}

/** The server's message for a failed ICU call, or `fallback`. */
export const icuErrorMessage = (error: unknown, fallback = 'Please try again.'): string =>
	(error as { response?: { data?: { message?: string } } })?.response?.data?.message || fallback
