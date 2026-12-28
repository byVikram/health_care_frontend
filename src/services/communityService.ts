// src/services/communityService.ts
//
// The communities a patient can join: a title, a short description and the link "Join" opens.
import ApiService from './apiService'
import { API_ENDPOINTS } from '../constants/apiUrls'

export interface CommunityGroup {
	id: string
	name: string
	description: string
	link: string
}

export interface PaginatedGroupsResponse {
	success: boolean
	message?: string
	data: CommunityGroup[]
	meta: { total: number; page: number; limit: number; pages: number }
}

export interface ListGroupsOptions {
	search?: string
	/** Page size; leave out to get every community. */
	limit?: number
	page?: number
}

export const listCommunityGroups = async (opts: ListGroupsOptions = {}): Promise<PaginatedGroupsResponse> => {
	const params: Record<string, unknown> = {}
	if (opts.search?.trim()) params.search = opts.search.trim()
	if (opts.limit) {
		params.limit = opts.limit
		params.page = opts.page ?? 1
	}
	const res = await ApiService.getWithParams<PaginatedGroupsResponse>(API_ENDPOINTS.COMMUNITIES.LIST, params)
	return res.data
}
