// src/types/doctor-search.ts

export interface DoctorSearchItem {
	id: string
	name: string
	is_verified: boolean
	avatar_s3_key: string | null
	location: string
	experience_years: number
	specialities: string[]
	qualifications?: string[]
	gender?: string | null
	/** A bookable slot is left today at the clinic shown. */
	available_today?: boolean
	languages?: string[]
	/** The visit types ('clinic_visit', 'video_call') the doctor has weekly hours for at the clinic shown. Only with include_slots. */
	visit_modes?: string[]
	/** The first day with a free time at the clinic shown, and its first free times ('HH:MM'). Only with include_slots. */
	next_slots?: { date: string; appointment_mode: 'clinic_visit' | 'video_call'; times: string[] } | null
	distance?: number
	hospital?: {
		/** The clinic's public id (the doctor page and the availability call use it). */
		id?: string
		name: string
		address: string
		latitude: number | null
		longitude: number | null
		offline_consultation_fee?: number | null
		video_consultation_fee?: number | null
	}
}

export interface DoctorSearchMeta {
	total: number
	page: number
	limit: number
	pages: number
}

export interface DoctorSearchResponse {
	success: boolean
	message: string
	data: DoctorSearchItem[]
	meta?: DoctorSearchMeta
	total?: number
	page?: number
	limit?: number
	pages?: number
}
