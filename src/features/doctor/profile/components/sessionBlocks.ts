// src/features/doctor/profile/components/sessionBlocks.ts
//
// The pieces the time-block editors share: the sessions of a day and the time maths of a block (formatting, the choices of a select, the default end
// of a new block, the number of slots).
import type { SectionSlots, TimeSlot } from '../../../../types/doctor-profile'

type Option = { value: string; label: string }

/** How a day is laid out: the sessions and the window each one covers. */
export const SESSIONS = [
	{ key: 'morning', label: 'Morning', start: '08:00', end: '12:00' },
	{ key: 'afternoon', label: 'Afternoon', start: '12:00', end: '17:00' },
	{ key: 'evening', label: 'Evening', start: '17:00', end: '21:00' },
]
export const MAX_BLOCKS_PER_SESSION = 3

export const toMinutes = (time: string) => {
	const [h, m] = time.split(':').map(Number)
	return h * 60 + m
}

export const toTime = (mins: number) =>
	String(Math.floor(mins / 60)).padStart(2, '0') + ':' + String(mins % 60).padStart(2, '0')

/** "08:00" -> "8:00 AM", "17:30" -> "5:30 PM" */
export const formatTime = (time: string) => {
	const [h, m] = time.split(':').map(Number)
	const period = h < 12 ? 'AM' : 'PM'
	const h12 = h === 0 ? 12 : h > 12 ? h - 12 : h
	return `${h12}:${String(m).padStart(2, '0')} ${period}`
}

/** Times from `from` to `to` (minutes of the day) every `step` minutes; the end itself only for an end-time list. */
export const timeOptions = (from: number, to: number, step: number, includeEnd: boolean): Option[] => {
	const options: Option[] = []
	for (let mins = from; includeEnd ? mins <= to : mins < to; mins += step) {
		const value = toTime(mins)
		options.push({ value, label: formatTime(value) })
	}
	return options
}

/** The options, plus the current value when it is not among them (hours saved outside the window or off the step). */
export const withCurrent = (options: Option[], current: string): Option[] =>
	options.some((o) => o.value === current)
		? options
		: [...options, { value: current, label: formatTime(current) }].sort((a, b) => a.value.localeCompare(b.value))

/**
 * The end a block gets by default: as many whole slots as fit from `start` up to `limit` (the session end, or the start of
 * the next block). When not even one slot fits it ends at the limit.
 */
export const defaultBlockEnd = (start: number, limit: number, step: number): number => {
	const slots = Math.floor((limit - start) / step)
	return slots >= 1 ? start + slots * step : limit
}

/** How many slots of `step` minutes the blocks hold. */
export const slotsOf = (blocks: TimeSlot[], step: number) =>
	blocks.reduce((total, b) => total + Math.max(0, Math.floor((toMinutes(b.end) - toMinutes(b.start)) / step)), 0)

/** A day's time ranges as session blocks (each range cut to the window of the session it falls in). */
export const rangesToSections = (ranges: TimeSlot[]): SectionSlots =>
	Object.fromEntries(
		SESSIONS.map((session) => [
			session.key,
			ranges
				.map((r) => ({
					start: toTime(Math.max(toMinutes(r.start), toMinutes(session.start))),
					end: toTime(Math.min(toMinutes(r.end), toMinutes(session.end))),
				}))
				.filter((b) => toMinutes(b.end) > toMinutes(b.start))
				.sort((a, b) => a.start.localeCompare(b.start)),
		])
	)

/** Session blocks as one list of ranges, in time order. */
export const sectionsToRanges = (sections: SectionSlots): TimeSlot[] =>
	Object.values(sections)
		.flat()
		.sort((a, b) => a.start.localeCompare(b.start))
