// src/features/doctor/detail/doctorDetailHelpers.ts
//
// Small readers over the doctor detail data that more than one card of the doctor page uses.
import type { SlotGroup } from '../../../components/common/DateSlotPicker/DateSlotPicker'
import type { DoctorDetailData, DoctorDetailDegree } from '../../../types/doctor-detail'

/** The qualifications to list: the full list when the API has it, else the single legacy degree. */
export function degreesOf(doctor: DoctorDetailData): DoctorDetailDegree[] {
	const details = doctor.details
	if (details.degrees && details.degrees.length > 0) return details.degrees
	if (details.degree || details.college) {
		return [
			{
				degree: details.degree,
				college: details.college,
				year_of_passing: details.year_of_passing,
				specialization: doctor.specialities?.[0] ?? null,
			},
		]
	}
	return []
}

/** The conditions and treatments the doctor listed, joined with the areas of expertise (no repeats). */
export function servicesOf(doctor: DoctorDetailData): string[] {
	const treatments = doctor.additionalDetail?.treatments?.map((t) => t.label) ?? []
	const expertise = doctor.additionalDetail?.areas_of_expertise?.map((a) => a.label) ?? []
	return [...new Set([...treatments, ...expertise])]
}

const WEEK = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday']
const SHORT = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** The weekday index (Monday = 0) a stored day name stands for ('monday', 'Mon', ...), or -1. */
const weekIndex = (name: string) => WEEK.findIndex((d) => d.slice(0, 3) === name.trim().toLowerCase().slice(0, 3))

/** True when the doctor has no hours on that date's weekday (only when the clinic has a list of days at all). */
export function isClosedOn(date: Date, workingDays: string[] | undefined): boolean {
	if (!workingDays || workingDays.length === 0) return false
	const mondayFirst = (date.getDay() + 6) % 7
	return !workingDays.some((d) => weekIndex(d) === mondayFirst)
}

/** "Mon – Sat" for a run of three or more days in a row, else "Tue, Thu". */
export function daysLabel(days: string[] | undefined): string {
	const idx = [...new Set((days ?? []).map(weekIndex).filter((i) => i >= 0))].sort((a, b) => a - b)
	if (idx.length === 0) return ''
	const run = idx.every((n, i) => i === 0 || n === idx[i - 1] + 1)
	return run && idx.length >= 3
		? `${SHORT[idx[0]]} – ${SHORT[idx[idx.length - 1]]}`
		: idx.map((i) => SHORT[i]).join(', ')
}

/** '17:30' as '5:30' (the slot grid says Morning / Afternoon / Evening, so no AM / PM). */
export function slotShort(hhmm: string): string {
	const [h, m] = hhmm.split(':').map(Number)
	if (Number.isNaN(h)) return hhmm
	return `${h % 12 === 0 ? 12 : h % 12}:${String(m || 0).padStart(2, '0')}`
}

/** "8–14 Oct" or "30 Oct – 5 Nov". */
export function dayRangeLabel(first: Date, last: Date): string {
	return first.getMonth() === last.getMonth()
		? `${first.getDate()}–${last.getDate()} ${MONTHS[first.getMonth()]}`
		: `${first.getDate()} ${MONTHS[first.getMonth()]} – ${last.getDate()} ${MONTHS[last.getMonth()]}`
}

export const WEEKDAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export type AvailabilityMode = 'clinic' | 'video'
type ApiAvailabilityMode = 'clinic_visit' | 'video_call'
type ApiAvailabilityBlock = {
	appointment_mode?: ApiAvailabilityMode
	sessions?: SlotGroup[]
}

const EMPTY_MODE_SLOTS: Record<AvailabilityMode, SlotGroup[]> = { clinic: [], video: [] }

/** The slot groups of the availability response, by visit type. */
export const normalizeAvailabilityByMode = (payload: unknown): Record<AvailabilityMode, SlotGroup[]> => {
	const data = Array.isArray(payload)
		? payload
		: payload && typeof payload === 'object' && Array.isArray((payload as { data?: unknown[] }).data)
			? (payload as { data: unknown[] }).data
			: []

	if (data.length === 0) return EMPTY_MODE_SLOTS

	// Backward compatibility: older API returned SlotGroup[] directly.
	if (data[0] && typeof data[0] === 'object' && 'label' in (data[0] as object) && 'slots' in (data[0] as object)) {
		return { clinic: data as SlotGroup[], video: [] }
	}

	const mapped: Record<AvailabilityMode, SlotGroup[]> = { clinic: [], video: [] }
	for (const item of data as ApiAvailabilityBlock[]) {
		const mode = item.appointment_mode
		const sessions = Array.isArray(item.sessions) ? item.sessions : []
		if (mode === 'clinic_visit') mapped.clinic = sessions
		if (mode === 'video_call') mapped.video = sessions
	}
	return mapped
}

/** '17:30' as '5:30 PM'. */
export function slotLong(hhmm: string): string {
	const [h, m] = hhmm.split(':').map(Number)
	if (Number.isNaN(h)) return hhmm
	return `${h % 12 === 0 ? 12 : h % 12}:${String(m || 0).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}
