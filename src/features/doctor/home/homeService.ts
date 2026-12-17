// src/features/doctor/home/homeService.ts
//
// The calls only Doctor Dashboard V2 makes. Everything else it reads comes from the services the Schedule page and the public pages
// already use (getAllAppointments, getMyClinics, listBlogs, listCommunityGroups ...), the same endpoints as the mobile Home.
import ApiService from '../../../services/apiService'
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import type { PaginatedQuestionsResponse, PatientQuestion } from '../../../services/qaService'

export interface OpenQuestions {
	/** How many public questions still have no answer (the count on "Needs your action"). */
	total: number
	/** The newest of them. */
	items: PatientQuestion[]
}

/** The public Q&A questions nobody has answered yet (mobile: listHealthQuestions with `answered=false`). */
export async function getOpenQuestions(limit = 3): Promise<OpenQuestions> {
	const res = await ApiService.getWithParams<PaginatedQuestionsResponse>(
		API_ENDPOINTS.QA.LIST,
		{ page: 1, limit, answered: false },
		{ suppressErrorToast: true }
	)
	return { total: res.data.meta?.total ?? res.data.data?.length ?? 0, items: res.data.data ?? [] }
}
