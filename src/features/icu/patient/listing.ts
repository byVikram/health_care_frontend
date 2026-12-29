// How the list is filtered, counted and sorted on the page.
import type { BedType, IcuHospital } from '../../../services/icuService'
import { BED_INFO, BED_TYPES } from '../icuFormat'

export type BedFilter = 'all' | BedType | 'ventilator'
export type SortKey = 'nearest' | 'beds' | 'updated'

export const BED_FILTERS: { value: BedFilter; label: string }[] = [
	{ value: 'all', label: 'All ICU beds' },
	...BED_TYPES.map((type) => ({ value: type as BedFilter, label: BED_INFO[type].name })),
	{ value: 'ventilator', label: 'Ventilator' },
]

export const SORT_OPTIONS: { value: SortKey; label: string }[] = [
	{ value: 'nearest', label: 'Nearest' },
	{ value: 'beds', label: 'Most beds free' },
	{ value: 'updated', label: 'Recently updated' },
]

/** The free beds of the chosen kind. */
export const freeFor = (hospital: IcuHospital, filter: BedFilter) => {
	if (filter === 'all') return hospital.total_free
	if (filter === 'ventilator') return hospital.ventilators_free
	return hospital.beds.find((bed) => bed.type === filter)?.free ?? 0
}

/** A hospital a family can call about this kind of bed now. */
export const isOpen = (hospital: IcuHospital, filter: BedFilter) =>
	hospital.accepting_admissions && freeFor(hospital, filter) > 0

/** "General ICU 4 · CCU 1 · Ventilator 3" */
export const bedLine = (hospital: IcuHospital) =>
	[
		...hospital.beds.filter((bed) => bed.free > 0).map((bed) => `${BED_INFO[bed.type].short} ${bed.free}`),
		...(hospital.ventilators_free > 0 ? [`Ventilator ${hospital.ventilators_free}`] : []),
	].join(' · ')

export const sortHospitals = (hospitals: IcuHospital[], sort: SortKey, filter: BedFilter) => {
	// the server's order is nearest first; the sort is stable, so ties stay that way
	if (sort === 'beds') return [...hospitals].sort((a, b) => freeFor(b, filter) - freeFor(a, filter))
	if (sort === 'updated')
		return [...hospitals].sort((a, b) => (a.updated_minutes_ago ?? 0) - (b.updated_minutes_ago ?? 0))
	return hospitals
}
