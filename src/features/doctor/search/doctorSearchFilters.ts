// src/features/doctor/search/doctorSearchFilters.ts
//
// The filters of the doctor search and how they are written to / read from the page URL and the search request.
import type { DoctorSearchItem } from '../../../types/doctor-search'
import type { DoctorSearchParams } from '../doctorService'

export interface FilterState {
	speciality: string
	consultationType: 'all' | 'clinic' | 'video'
	/** Only doctors with a bookable slot then: today, tomorrow or on any of the next 7 days; '' = any. */
	available: '' | 'today' | 'tomorrow'
	/** Fee bands as the endpoint writes them: '0-499', '500-800', '801-'. */
	feeBands: string[]
	/** 0 = any. */
	minExperience: number
	gender: '' | 'female' | 'male'
	/** Spoken languages; a doctor matches any. [] = any. */
	languages: string[]
}

export const DEFAULT_FILTERS: FilterState = {
	speciality: '',
	consultationType: 'all',
	available: '',
	feeBands: [],
	minExperience: 0,
	gender: '',
	languages: [],
}

export const filtersFromUrl = (params: URLSearchParams): FilterState => {
	const type = params.get('consultation_type')
	const gender = params.get('gender')
	const available = params.get('available')
	return {
		speciality: params.get('speciality_id') || '',
		consultationType: type === 'clinic' || type === 'video' ? type : 'all',
		available: available === 'today' || available === 'tomorrow' ? available : '',
		feeBands: (params.get('fee_range') || '').split(',').filter(Boolean),
		minExperience: Number(params.get('min_experience')) || 0,
		gender: gender === 'female' || gender === 'male' ? gender : '',
		languages: (params.get('language') || '').split(',').filter(Boolean),
	}
}

/** The URL pieces of the filters (only what differs from the default). */
export const filtersToUrl = (filters: FilterState, next: URLSearchParams) => {
	if (filters.speciality) next.set('speciality_id', filters.speciality)
	if (filters.consultationType !== 'all') next.set('consultation_type', filters.consultationType)
	if (filters.available) next.set('available', filters.available)
	if (filters.feeBands.length) next.set('fee_range', filters.feeBands.join(','))
	if (filters.minExperience) next.set('min_experience', String(filters.minExperience))
	if (filters.gender) next.set('gender', filters.gender)
	if (filters.languages.length) next.set('language', filters.languages.join(','))
}

/** The search endpoint's parameters for the filters. */
export const filtersToParams = (filters: FilterState): DoctorSearchParams => ({
	speciality_id: filters.speciality || undefined,
	appointment_mode:
		filters.consultationType === 'clinic'
			? 'clinic_visit'
			: filters.consultationType === 'video'
				? 'video_call'
				: undefined,
	available_when: filters.available || undefined,
	fee_range: filters.feeBands.length ? filters.feeBands.join(',') : undefined,
	min_experience: filters.minExperience || undefined,
	gender: filters.gender || undefined,
	language: filters.languages.length ? filters.languages.join(',') : undefined,
})

export const hasActiveFilters = (filters: FilterState) =>
	!!filters.speciality ||
	filters.consultationType !== 'all' ||
	!!filters.available ||
	filters.feeBands.length > 0 ||
	filters.minExperience > 0 ||
	!!filters.gender ||
	filters.languages.length > 0

// ─── Sorting (the same options as the mobile app's "Sort by" sheet) ───────

export type SortKey = 'soon' | 'near' | 'fee' | 'feeD' | 'exp'

/** What the list opens on: the closest clinic first, ordered by the server before paging. */
export const DEFAULT_SORT: SortKey = 'near'

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
	{ value: 'soon', label: 'Earliest available' },
	{ value: 'near', label: 'Nearest first' },
	{ value: 'fee', label: 'Fee: low to high' },
	{ value: 'feeD', label: 'Fee: high to low' },
	{ value: 'exp', label: 'Most experienced' },
]

export const isSortKey = (value: string | null): value is SortKey => SORT_OPTIONS.some((o) => o.value === value)

/** Ascending numeric compare that keeps missing values at the end. */
const compareNullableAsc = (a: number | null | undefined, b: number | null | undefined) => {
	const aMissing = a == null
	const bMissing = b == null
	if (aMissing || bMissing) return aMissing === bMissing ? 0 : aMissing ? 1 : -1
	return a - b
}

/** The fee a card shows: the video fee when video is asked for, else the clinic fee (or the video fee). */
export const shownFee = (d: DoctorSearchItem, mode: FilterState['consultationType']): number | null => {
	const h = d.hospital
	if (!h) return null
	if (mode === 'video') return Number(h.video_consultation_fee) || null
	return Number(h.offline_consultation_fee) || Number(h.video_consultation_fee) || null
}

/**
 * The doctors in the chosen order. The server already orders by relevance, and by distance for "Nearest first" (before paging);
 * the other orders sort the doctors of the page on screen, as the mobile app does with the doctors it has loaded.
 */
export function sortDoctors(
	doctors: DoctorSearchItem[],
	sort: SortKey,
	mode: FilterState['consultationType']
): DoctorSearchItem[] {
	switch (sort) {
		case 'soon':
			return [...doctors].sort((a, b) => Number(!!b.available_today) - Number(!!a.available_today))
		case 'near':
			return [...doctors].sort((a, b) => compareNullableAsc(a.distance, b.distance))
		case 'fee':
			return [...doctors].sort((a, b) => compareNullableAsc(shownFee(a, mode), shownFee(b, mode)))
		case 'feeD':
			return [...doctors].sort((a, b) => {
				const x = shownFee(a, mode)
				const y = shownFee(b, mode)
				if (x == null || y == null) return x == null && y == null ? 0 : x == null ? 1 : -1 // no fee: last
				return y - x
			})
		case 'exp':
			return [...doctors].sort((a, b) => (b.experience_years || 0) - (a.experience_years || 0))
		default:
			return doctors
	}
}
