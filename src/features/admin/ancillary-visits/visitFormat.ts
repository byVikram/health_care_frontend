// src/features/admin/ancillary-visits/visitFormat.ts
import { DESK, type DeskTone } from '../../../styles/deskTokens'
import { clockText, dayText } from '../shared/people/peopleFormat'
import type { VisitItem, VisitState } from './types'

export const VISIT_STATE: Record<VisitState, { label: string; tone: DeskTone; bg?: string; fg?: string }> = {
	finding: { label: 'Finding provider', tone: 'wait' },
	scheduled: { label: 'Scheduled', tone: 'quiet' },
	accepted: { label: 'Accepted', tone: 'move', bg: DESK.primarySoft, fg: DESK.primary },
	late: { label: 'Late start', tone: 'bad' },
	on_the_way: { label: 'On the way', tone: 'move' },
	arrived: { label: 'Arrived', tone: 'move' },
	in_progress: { label: 'In progress', tone: 'ok' },
	completed: { label: 'Completed', tone: 'done' },
	cancelled: { label: 'Cancelled', tone: 'bad' },
	no_show: { label: 'No-show', tone: 'bad' },
	unassigned: { label: 'No provider', tone: 'bad' },
}

/** "18 min", or whole hours once it is more than one. */
const lateText = (minutes: number) => (minutes < 60 ? `${minutes} min` : `${Math.floor(minutes / 60)} hr`)

/** "10:30 AM", "Started 9:02 AM", "10:00 AM · 18 min late"; another day is named above it. */
export const visitTime = (visit: VisitItem) => {
	if (!visit.date) {
		const ago = visit.requested_minutes_ago
		const asked =
			ago === null ? '' : ago < 60 ? `requested ${ago} min ago` : `requested ${Math.floor(ago / 60)} hr ago`
		return { day: '', time: 'Now', note: asked }
	}
	const day = dayText(visit.date)
	const started = visit.state === 'in_progress' && visit.started_at_time
	return {
		day: day === 'Today' ? '' : day,
		time: started ? `Started ${clockText(visit.started_at_time)}` : clockText(visit.start_time),
		note: visit.minutes_late === null ? '' : `${lateText(visit.minutes_late)} late`,
	}
}

/** The whole of it on one line, for the side panel. */
export const visitWhen = (visit: VisitItem) => {
	const { day, time, note } = visitTime(visit)
	return [day || (visit.date ? 'Today' : ''), time, note].filter(Boolean).join(' · ')
}
