// Names, tones and short texts both sides of ICU care share (the same wording as the mobile app's features/icu/icuFormat.ts).

import { DESK, DESK_TONES } from '../../styles/deskTokens'
import type { BedType, HospitalType, IcuHospital } from '../../services/icuService'

export const BED_TYPES: BedType[] = ['general', 'cardiac', 'neonatal', 'paediatric', 'hdu', 'isolation']

export const BED_INFO: Record<BedType, { name: string; short: string; partnerHint: string; patientHint: string }> = {
	general: { name: 'General ICU', short: 'General ICU', partnerHint: 'Adult critical care', patientHint: 'Adults' },
	cardiac: { name: 'Cardiac ICU (CCU)', short: 'CCU', partnerHint: 'Heart care', patientHint: 'Heart' },
	neonatal: { name: 'Neonatal ICU (NICU)', short: 'NICU', partnerHint: 'Newborns', patientHint: 'Newborns' },
	paediatric: { name: 'Paediatric ICU (PICU)', short: 'PICU', partnerHint: 'Children', patientHint: 'Children' },
	hdu: { name: 'High dependency (HDU)', short: 'HDU', partnerHint: 'Step-down care', patientHint: 'Step-down' },
	isolation: {
		name: 'Isolation ICU',
		short: 'Isolation',
		partnerHint: 'Infectious cases',
		patientHint: 'Infections',
	},
}

export const HOSPITAL_TYPE_OPTIONS: { value: HospitalType; label: string }[] = [
	{ value: 'multispeciality', label: 'Multispeciality' },
	{ value: 'heart', label: 'Heart hospital' },
	{ value: 'children', label: "Children's hospital" },
	{ value: 'general', label: 'General hospital' },
]

export const hospitalTypeLabel = (type: HospitalType | null) =>
	HOSPITAL_TYPE_OPTIONS.find((option) => option.value === type)?.label ?? ''

export const hospitalTone = (type: HospitalType | null) => {
	if (type === 'heart') return DESK_TONES.bad
	if (type === 'children') return DESK_TONES.wait
	return { bg: DESK.primaryTint, fg: DESK.primary }
}

/** 3 or more free is "Available", 1–2 "Few left", none "Full". */
export const bedLevel = (free: number) => {
	if (free >= 3) return { label: 'Available', ...DESK_TONES.ok }
	if (free >= 1) return { label: 'Few left', ...DESK_TONES.wait }
	return { label: 'Full', ...DESK_TONES.bad }
}

/** Numbers older than this are flagged: the family should call before they set out. */
export const STALE_MINUTES = 6 * 60

export const isStale = (minutes: number | null) => minutes != null && minutes >= STALE_MINUTES

/** "just now", "20 min ago", "3 hrs ago", "2 days ago". */
export const agoLabel = (minutes: number | null) => {
	if (minutes == null) return 'not yet'
	if (minutes < 1) return 'just now'
	if (minutes < 60) return `${minutes} min ago`
	const hours = Math.floor(minutes / 60)
	if (hours < 24) return `${hours} hr${hours > 1 ? 's' : ''} ago`
	const days = Math.floor(hours / 24)
	return `${days} day${days > 1 ? 's' : ''} ago`
}

export const placeOf = (hospital: Pick<IcuHospital, 'area' | 'city'>) =>
	[hospital.area, hospital.city].filter(Boolean).join(', ')

export const fullAddress = (hospital: IcuHospital) =>
	[hospital.address, hospital.area, hospital.city, hospital.state].filter(Boolean).join(', ') +
	(hospital.pincode ? ` ${hospital.pincode}` : '')

export const phoneLabel = (number: string | null) => (number ? `+91 ${number}` : '')

export const telLink = (number: string | null) => (number ? `tel:+91${number}` : undefined)

export const directionsLink = (hospital: IcuHospital) =>
	`https://www.google.com/maps/dir/?api=1&destination=${
		hospital.latitude != null && hospital.longitude != null
			? `${hospital.latitude},${hospital.longitude}`
			: encodeURIComponent(`${hospital.name}, ${fullAddress(hospital)}`)
	}`

export const initialsOf = (name: string) =>
	name
		.split(/\s+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((word) => word[0].toUpperCase())
		.join('')
