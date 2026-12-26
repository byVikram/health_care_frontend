// src/features/doctor/profile/availabilityOverrides.ts
//
// The maths of a doctor's "special days" (a date that differs from the weekly hours), the same as the mobile app's Availability screen:
// "Unavailable all day", "Take a break" (the weekly hours minus a window) and "Change my hours" are all saved as blocked windows (and,
// for time outside the weekly hours, extra-hours rows) on the doctor's date overrides.
import type { SlotOverrideBatchPayload, SlotOverrideItem } from '../doctorService'

export interface TimeRange {
	start: string // 'HH:MM'
	end: string // 'HH:MM'
}

/** One special day of a clinic and visit type, put together from its override rows. */
export interface SpecialDay {
	/** The ids of the rows it is made of (all removed together). */
	ids: number[]
	date: string // YYYY-MM-DD
	/** Unavailable the whole day. */
	off: boolean
	/** The open ranges of the day (empty when `off`). */
	ranges: TimeRange[]
}

export type VisitMode = 'clinic' | 'video'

/** The last minute of a day. */
export const DAY_END = '23:59'

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export const toMinutes = (hhmm: string): number => {
	const [h, m] = hhmm.split(':').map(Number)
	return (h || 0) * 60 + (m || 0)
}

export const toHHMM = (minutes: number): string =>
	`${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`

/** "09:00" -> "9 AM", "13:30" -> "1:30 PM", "23:59" -> "11:59 PM". */
export const formatTime = (hhmm: string): string => {
	const total = toMinutes(hhmm)
	const h = Math.floor(total / 60)
	const m = total % 60
	const h12 = h % 12 || 12
	return `${h12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h < 12 ? 'AM' : 'PM'}`
}

export const formatRange = (r: TimeRange) => `${formatTime(r.start)}–${formatTime(r.end)}`

export const toIsoDate = (date: Date) =>
	`${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`

export const parseIsoDate = (iso: string) => {
	const [y, m, d] = iso.split('-').map(Number)
	return new Date(y, m - 1, d)
}

/** The next `count` days starting today (the dates a special day can be set on). */
export const upcomingDates = (count = 21): Date[] => {
	const today = new Date()
	return Array.from({ length: count }, (_, i) => new Date(today.getFullYear(), today.getMonth(), today.getDate() + i))
}

export const specialDayTitle = (o: SpecialDay) => {
	const d = parseIsoDate(o.date)
	return `${DAY_SHORT[d.getDay()]} ${d.getDate()} ${MONTHS[d.getMonth()]}`
}
export const specialDayMonth = (o: SpecialDay) => MONTHS[parseIsoDate(o.date).getMonth()].toUpperCase()
export const specialDayNumber = (o: SpecialDay) => String(parseIsoDate(o.date).getDate())

/** `ranges` with the window [from, to) (minutes from midnight) cut out. */
export const subtractBreak = (ranges: TimeRange[], from: number, to: number): TimeRange[] =>
	ranges.flatMap((r) => {
		const s = toMinutes(r.start)
		const e = toMinutes(r.end)
		if (to <= s || from >= e) return [r]
		const out: TimeRange[] = []
		if (from > s) out.push({ start: r.start, end: toHHMM(from) })
		if (to < e) out.push({ start: toHHMM(to), end: r.end })
		return out
	})

const overlaps = (a: TimeRange, b: TimeRange) =>
	toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end)

/** What is wrong with the range at `index`, or null. */
export const rangeError = (ranges: TimeRange[], index: number): string | null => {
	const r = ranges[index]
	if (toMinutes(r.end) <= toMinutes(r.start)) return 'End time must be after start time'
	if (ranges.some((o, j) => j !== index && overlaps(r, o))) return 'Overlaps another time on this day'
	return null
}

/** Complement of `ranges` within the day (sorted, merged): what to block to leave only `ranges` open. */
export const blocksLeavingOpen = (ranges: TimeRange[]): TimeRange[] => {
	const sorted = [...ranges].sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
	const blocks: TimeRange[] = []
	let cursor = 0
	for (const r of sorted) {
		const s = toMinutes(r.start)
		if (s > cursor) blocks.push({ start: toHHMM(cursor), end: r.start })
		cursor = Math.max(cursor, toMinutes(r.end))
	}
	if (cursor < toMinutes(DAY_END)) blocks.push({ start: toHHMM(cursor), end: DAY_END })
	return blocks
}

const openFromBlocks = (blocks: TimeRange[]): TimeRange[] => {
	const sorted = [...blocks].sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
	const open: TimeRange[] = []
	let cursor = 0
	for (const b of sorted) {
		const s = toMinutes(b.start)
		if (s > cursor) open.push({ start: toHHMM(cursor), end: b.start })
		cursor = Math.max(cursor, toMinutes(b.end))
	}
	if (cursor < toMinutes(DAY_END)) open.push({ start: toHHMM(cursor), end: DAY_END })
	return open
}

const apiMode = (mode: VisitMode) => (mode === 'clinic' ? 'clinic_visit' : 'video_call')

const blockedWindows = (list: SlotOverrideItem[]): TimeRange[] =>
	list.filter((r) => r.is_blocked).map((r) => ({ start: r.start_time.slice(0, 5), end: r.end_time.slice(0, 5) }))

/**
 * A special day is saved as the blocks around its open time, so its blocks always reach both ends of the day (00:00 and 23:59).
 * A single blocked slot (from "Block or open single slots") does not, and is not a special day.
 */
const isSpecialDay = (blocks: TimeRange[]) =>
	blocks.some((b) => b.start === '00:00') && blocks.some((b) => b.end === DAY_END)

/** The special days (today onwards) of one clinic and visit type, from the doctor's override rows. */
export const groupSpecialDays = (
	rows: SlotOverrideItem[],
	hospitalPublicId: string,
	mode: VisitMode,
	today: string
): SpecialDay[] => {
	const byDate = new Map<string, SlotOverrideItem[]>()
	for (const r of rows) {
		if (r.hospital_public_id !== hospitalPublicId || r.appointment_mode !== apiMode(mode)) continue
		byDate.set(r.date, [...(byDate.get(r.date) ?? []), r])
	}
	return [...byDate.entries()]
		.filter(([date]) => date >= today)
		.sort(([a], [b]) => a.localeCompare(b))
		.map(([date, list]) => [date, list, blockedWindows(list)] as const)
		.filter(([, , blocks]) => isSpecialDay(blocks))
		.map(([date, list, blocks]) => {
			const open = openFromBlocks(blocks)
			return { ids: list.map((r) => r.id), date, off: open.length === 0, ranges: open }
		})
}

/** The part of `ranges` outside the weekly hours: it needs its own rows, since slots are cut from the weekly hours. */
const extraHours = (ranges: TimeRange[], weekly: TimeRange[]): TimeRange[] =>
	weekly.reduce((left, w) => subtractBreak(left, toMinutes(w.start), toMinutes(w.end)), ranges)

/** The request that saves a special day. */
export const specialDayPayload = (
	hospitalPublicId: string,
	mode: VisitMode,
	day: { date: string; off: boolean; ranges: TimeRange[] },
	/** The weekly ranges of that date: time outside them is sent as extra hours. */
	weekly: TimeRange[] = []
): SlotOverrideBatchPayload => ({
	hospital_id: hospitalPublicId,
	appointment_mode: apiMode(mode),
	date: day.date,
	slots: [
		...(day.off ? [{ start: '00:00', end: DAY_END }] : blocksLeavingOpen(day.ranges)).map((b) => ({
			start_time: b.start,
			end_time: b.end,
			is_blocked: true,
		})),
		...(day.off ? [] : extraHours(day.ranges, weekly)).map((r) => ({
			start_time: r.start,
			end_time: r.end,
			is_blocked: false,
		})),
	],
})
