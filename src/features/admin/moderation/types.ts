// src/features/admin/moderation/types.ts

export type ReviewKind = 'doctor' | 'home_care'
export type ReviewStatus = 'pending' | 'approved' | 'hidden' | 'deleted'

export interface ReviewItem {
	id: string
	type: ReviewKind
	patient_name: string | null
	provider_name: string | null
	/** The clinic, or the home-care service. */
	context: string | null
	rating: number
	comment: string | null
	status: ReviewStatus
	created_at: string
}

export interface ReviewStats {
	total: number
	/** Of the published reviews; null when there are none. */
	average: number | null
	pending: number
	hidden: number
}

export interface Page<T> {
	items: T[]
	total: number
}

export type QuestionStatus = 'pending' | 'approved' | 'flagged' | 'hidden'

export type HideReason = 'personal_details' | 'advertising' | 'needs_in_person_care' | 'not_a_health_question' | 'other'

export interface Question {
	id: string
	gender: string
	age: string
	location: string | null
	tag: string
	question: string
	short_description: string
	full_description: string
	history: string | null
	status: QuestionStatus
	hidden_reason: HideReason | null
	/** "Ramesh K." */
	asked_by: string | null
	minutes_ago: number | null
	answers_count?: number
}

export interface QuestionReply {
	id: string
	content: string
	status: QuestionStatus
	user_name: string
	minutes_ago: number | null
}

export interface QuestionAnswer {
	id: string
	answer: string
	status: QuestionStatus
	doctor_name: string
	minutes_ago: number | null
	replies: QuestionReply[]
}

export interface QuestionDetail extends Question {
	answers: QuestionAnswer[]
}

export interface QuestionStats {
	pending: number
	approved: number
	hidden: number
}

export interface Community {
	id: string
	title: string
	description: string | null
	link: string | null
	show_in_app: boolean
	added_at: string
	state: 'live' | 'hidden' | 'no_link'
}

export interface CommunityInput {
	title: string
	description: string
	link: string
}

export interface PendingComment {
	id: string
	content: string
	status: string
	created_at: string
	user_name: string
	post_title: string
}
