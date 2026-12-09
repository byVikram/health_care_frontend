// src/features/medical-records/medicalRecordsView.ts
//
// Pure helpers behind the Medical records page (the same rules as the mobile app's medicalRecordsView.ts): how a backend record becomes
// a row, the tab counts, the search, the grouping by month and how a file is described. No React and no network, so the page is layout.
import type { MedicalRecord, RecordApi, RecordKind, RecordsTab, RecordType } from './medicalRecordsTypes'

const MONTHS = [
	'January',
	'February',
	'March',
	'April',
	'May',
	'June',
	'July',
	'August',
	'September',
	'October',
	'November',
	'December',
]

/** The caps line over a row, and the tile of each kind of record. */
export const KIND_LABELS: Record<RecordKind, string> = { prescription: 'PRESCRIPTION', lab_report: 'LAB REPORT' }
export const RECORD_TABS: { value: RecordsTab; label: string }[] = [
	{ value: 'all', label: 'All' },
	{ value: 'rx', label: 'Prescriptions' },
	{ value: 'lab', label: 'Lab reports' },
	{ value: 'up', label: 'My uploads' },
]

/** The tab type a kind of record made by someone else has. */
const KIND_TYPE: Record<RecordKind, RecordType> = { prescription: 'rx', lab_report: 'lab' }
const TAB_KIND: Record<'rx' | 'lab', RecordKind> = { rx: 'prescription', lab: 'lab_report' }

/** A YYYY-MM-DD date as a local date (no time zone shift), or null when it is not one. */
export function parseDateOnly(iso: string): Date | null {
	const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
	if (!match) return null
	const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
	return Number.isNaN(date.getTime()) ? null : date
}

/** "SEPTEMBER 2026" for a YYYY-MM-DD date. */
export function monthHeading(iso: string): string {
	const date = parseDateOnly(iso)
	return date ? `${MONTHS[date.getMonth()].toUpperCase()} ${date.getFullYear()}` : ''
}

/** "5 Sep 2026" for a YYYY-MM-DD date. */
export function recordDateLabel(iso: string): string {
	const date = parseDateOnly(iso)
	return date ? `${date.getDate()} ${MONTHS[date.getMonth()].slice(0, 3)} ${date.getFullYear()}` : iso
}

/** Today as YYYY-MM-DD in the browser's own calendar (what the date field starts on). */
export function todayIso(): string {
	const now = new Date()
	const month = String(now.getMonth() + 1).padStart(2, '0')
	const day = String(now.getDate()).padStart(2, '0')
	return `${now.getFullYear()}-${month}-${day}`
}

/** "PDF" or "Photo". */
export const describeContentType = (contentType: string | null | undefined): string | undefined =>
	contentType ? (contentType === 'application/pdf' ? 'PDF' : 'Photo') : undefined

export const isPdfFile = (file: File): boolean => file.type === 'application/pdf' || /\.pdf$/i.test(file.name)

/** The 2-4 letters on a file's thumbnail: "PDF", "JPG", "PNG". */
export function fileBadge(file: File): string {
	if (isPdfFile(file)) return 'PDF'
	const extension = file.name.split('.').pop()?.toUpperCase() ?? ''
	return extension && extension.length <= 4 ? extension : 'IMG'
}

/** "640 KB" / "1.2 MB". */
export function fileSizeLabel(bytes: number): string {
	if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
	return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

/**
 * The backend's record as the page shows it. `memberId` is the person whose list it came from. A record is named by its kind; a visit's
 * prescription (`source` 'visit') has the doctor in its title and the clinic as `provider`, shown as its subtitle.
 */
export function recordFromApi(api: RecordApi, memberId: string): MedicalRecord {
	const visit = api.source === 'visit'
	return {
		id: api.id,
		memberId,
		type: api.source === 'patient' ? 'up' : KIND_TYPE[api.kind],
		kind: api.kind,
		// A visit's title is "Prescription · Dr. Anjali Singh": the row's caption already says Prescription, so only the doctor is the title.
		title: visit ? api.title.replace(/^Prescription\s*·\s*/, '') || api.title : api.title,
		subtitle: visit ? (api.provider ?? undefined) : describeContentType(api.file?.content_type),
		date: api.record_date,
		appointmentId: api.appointment_id ?? undefined,
	}
}

/**
 * The small caps line above a row's title: what an upload was filed as, or the type of a record made by someone else. Left out when the
 * title already says it (a record named by its kind is "Lab report", and a caption "LAB REPORT" over it would read twice).
 */
export function captionOf(record: MedicalRecord): string | undefined {
	const caption = KIND_LABELS[record.kind]
	return record.title.toUpperCase() === caption ? undefined : caption
}

/**
 * The tabs: "Prescriptions" and "Lab reports" hold every record of that kind, the patient's own uploads included (the upload dialog says
 * "Shows under Prescriptions"); "My uploads" holds the patient's own uploads of both kinds.
 */
export function tabCounts(records: MedicalRecord[]): Record<RecordsTab, number> {
	return {
		all: records.length,
		rx: records.filter((record) => record.kind === 'prescription').length,
		lab: records.filter((record) => record.kind === 'lab_report').length,
		up: records.filter((record) => record.type === 'up').length,
	}
}

const inTab = (record: MedicalRecord, tab: RecordsTab): boolean => {
	if (tab === 'all') return true
	if (tab === 'up') return record.type === 'up'
	return record.kind === TAB_KIND[tab]
}

/** Newest first; records of the same day keep the order they came in. */
const byDateDesc = (a: MedicalRecord, b: MedicalRecord): number => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0)

/** The records of one tab that match a search of the title, the subtitle and the kind's name (case-insensitive), newest first. */
export function filterRecords(records: MedicalRecord[], tab: RecordsTab, query: string): MedicalRecord[] {
	const needle = query.trim().toLowerCase()
	return records
		.filter((record) => inTab(record, tab))
		.filter(
			(record) =>
				!needle ||
				`${record.title} ${record.subtitle ?? ''} ${KIND_LABELS[record.kind]}`.toLowerCase().includes(needle)
		)
		.sort(byDateDesc)
}

export interface RecordGroup {
	label: string
	records: MedicalRecord[]
}

/** Records (already filtered and newest first) under one heading per month. */
export function groupByMonth(records: MedicalRecord[]): RecordGroup[] {
	const groups: RecordGroup[] = []
	for (const record of records) {
		const label = monthHeading(record.date) || record.date
		const last = groups[groups.length - 1]
		if (last && last.label === label) last.records.push(record)
		else groups.push({ label, records: [record] })
	}
	return groups
}
