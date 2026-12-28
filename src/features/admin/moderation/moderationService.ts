// src/features/admin/moderation/moderationService.ts
//
// Reviews, health questions, community links and blog comments waiting for a decision.
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import ApiService from '../../../services/apiService'
import type {
	Community,
	CommunityInput,
	HideReason,
	Page,
	PendingComment,
	QuestionDetail,
	QuestionStats,
	QuestionStatus,
	Question,
	ReviewItem,
	ReviewKind,
	ReviewStats,
	ReviewStatus,
} from './types'

interface Envelope<T> {
	success: boolean
	data: T
	message?: string
}

const params = (values: Record<string, unknown>) =>
	Object.fromEntries(Object.entries(values).filter(([, value]) => value !== undefined && value !== ''))

const get = async <T>(url: string, query: Record<string, unknown> = {}) => {
	const res = await ApiService.getWithParams<Envelope<T>>(url, params(query))
	return res.data.data
}

export const listReviews = (query: Record<string, unknown>) => get<Page<ReviewItem>>(API_ENDPOINTS.ADMIN.REVIEWS, query)

export const getReviewStats = () => get<ReviewStats>(API_ENDPOINTS.ADMIN.REVIEW_STATS)

export const setReviewStatus = async (kind: ReviewKind, id: string, status: ReviewStatus) => {
	const res = await ApiService.patch<Envelope<unknown>>(API_ENDPOINTS.ADMIN.REVIEW_STATUS(kind, id), { status })
	return res.data
}

export const listQuestions = (query: Record<string, unknown>) =>
	get<Page<Question>>(API_ENDPOINTS.ADMIN.QA_QUESTIONS, query)

export const getQuestionStats = () => get<QuestionStats>(API_ENDPOINTS.ADMIN.QA_STATS)

export const getQuestion = (id: string) => get<QuestionDetail>(API_ENDPOINTS.ADMIN.QA_QUESTION_DETAIL(id))

export const setQuestionStatus = async (id: string, status: QuestionStatus, reason?: HideReason) => {
	const res = await ApiService.patch<Envelope<unknown>>(API_ENDPOINTS.ADMIN.QA_QUESTION_STATUS(id), {
		status,
		reason,
	})
	return res.data
}

export const setAnswerStatus = async (id: string, status: QuestionStatus) => {
	const res = await ApiService.patch<Envelope<unknown>>(API_ENDPOINTS.ADMIN.QA_ANSWER_STATUS(id), { status })
	return res.data
}

export const setReplyStatus = async (id: string, status: QuestionStatus) => {
	const res = await ApiService.patch<Envelope<unknown>>(API_ENDPOINTS.ADMIN.QA_REPLY_STATUS(id), { status })
	return res.data
}

export const listCommunities = (query: Record<string, unknown>) =>
	get<Page<Community>>(API_ENDPOINTS.ADMIN.COMMUNITIES, query)

export const getCommunity = (id: string) => get<Community>(API_ENDPOINTS.ADMIN.COMMUNITY_DETAIL(id))

export const saveCommunity = async (values: CommunityInput, id?: string) => {
	const res = id
		? await ApiService.put<Envelope<Community>>(API_ENDPOINTS.ADMIN.COMMUNITY_DETAIL(id), values)
		: await ApiService.post<Envelope<Community>>(API_ENDPOINTS.ADMIN.COMMUNITIES, values)
	return res.data
}

export const setCommunityVisibility = async (id: string, show_in_app: boolean) => {
	const res = await ApiService.patch<Envelope<Community>>(API_ENDPOINTS.ADMIN.COMMUNITY_VISIBILITY(id), {
		show_in_app,
	})
	return res.data
}

export const deleteCommunity = async (id: string) => {
	const res = await ApiService.delete<Envelope<unknown>>(API_ENDPOINTS.ADMIN.COMMUNITY_DETAIL(id))
	return res.data
}

export const listPendingComments = () => get<PendingComment[]>(API_ENDPOINTS.ADMIN.PENDING_COMMENTS)

export const moderateComment = async (id: string, status: 'approved' | 'flagged' | 'hidden') => {
	const res = await ApiService.post<Envelope<unknown>>(
		`${API_ENDPOINTS.ADMIN.MODERATE_COMMENT(id)}?status=${status}`,
		{}
	)
	return res.data
}
