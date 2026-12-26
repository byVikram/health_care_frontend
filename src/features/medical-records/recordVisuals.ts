// src/features/medical-records/recordVisuals.ts
//
// The icons of the Medical records page (design: Medical records, desktop) and the two kinds the upload dialog offers.
import type { RecordKind, RecordType } from './medicalRecordsTypes'

/** The tile icon of each type of record (24x24 stroke paths): a prescription sheet, a flask, a folder for the patient's own upload. */
export const RECORD_ICONS: Record<RecordType, string> = {
	rx: 'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h4',
	lab: 'M9 3h6M10 3v6L4.8 18.2A1.9 1.9 0 0 0 6.4 21h11.2a1.9 1.9 0 0 0 1.6-2.8L14 9V3M7.5 15h9',
	up: 'M4 7a2 2 0 0 1 2-2h4l2 2h6a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z',
}

/** What the upload dialog calls a kind, and the line under the choice. */
export const UPLOAD_KINDS: { value: RecordKind; label: string; hint: string }[] = [
	{ value: 'prescription', label: 'Prescription', hint: 'Shows under Prescriptions · medicines advised by a doctor' },
	{ value: 'lab_report', label: 'Lab report', hint: 'Shows under Lab reports · blood tests, scans and results' },
]

/** The tag on a row: only the patient's own uploads carry one; a record a doctor or lab made says it came from Karolahealth. */
export const SOURCE_TAGS: Record<RecordType, string> = {
	up: 'Uploaded by you',
	rx: 'Karolahealth',
	lab: 'Karolahealth',
}
