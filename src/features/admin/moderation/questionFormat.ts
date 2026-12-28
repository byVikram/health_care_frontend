// src/features/admin/moderation/questionFormat.ts
import { DESK } from '../../../styles/deskTokens'
import { minutesAgoText } from '../shared/people/peopleFormat'
import type { HideReason, Question, QuestionStatus } from './types'

export const QUESTION_STATUS: Record<QuestionStatus, { label: string; bg: string; fg: string }> = {
	pending: { label: 'Pending approval', bg: DESK.warningSoft, fg: DESK.warning },
	flagged: { label: 'Flagged', bg: DESK.dangerSoft, fg: DESK.danger },
	approved: { label: 'Listed in app', bg: DESK.successSoft, fg: DESK.success },
	hidden: { label: 'Hidden', bg: DESK.chip, fg: DESK.muted },
}

export const HIDE_REASONS: Record<HideReason, string> = {
	personal_details: 'Has personal details',
	advertising: 'Advertisement',
	needs_in_person_care: 'Needs care in person',
	not_a_health_question: 'Not a health question',
	other: 'Against the guidelines',
}

/** "Ramesh K. · Male, 61 yrs · 1 hr ago" */
export const askedLine = (q: Question) =>
	[
		q.asked_by,
		[q.gender && q.gender.charAt(0).toUpperCase() + q.gender.slice(1), q.age && `${q.age} yrs`]
			.filter(Boolean)
			.join(', '),
		minutesAgoText(q.minutes_ago, ''),
	]
		.filter(Boolean)
		.join(' · ')
