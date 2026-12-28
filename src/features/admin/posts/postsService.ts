// src/features/admin/posts/postsService.ts
//
// Blogs and health articles: one list on the server (/api/admin/blogs), told apart by `content_type`.
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import ApiService from '../../../services/apiService'
import type { Page } from '../moderation/types'
import type { AuthorDoctor, Post, PostInput, PostOptions, PostRow, PostStats, PostStatus } from './types'

interface Envelope<T> {
	success: boolean
	data: T
	message?: string
}

interface Saved {
	id: string
	slug: string
	title: string
	status: PostStatus
}

const get = async <T>(url: string, query: Record<string, unknown> = {}) => {
	const set = Object.fromEntries(Object.entries(query).filter(([, value]) => value !== undefined && value !== ''))
	const res = await ApiService.getWithParams<Envelope<T>>(url, set)
	return res.data.data
}

export const listPosts = (query: Record<string, unknown>) => get<Page<PostRow>>(API_ENDPOINTS.ADMIN.BLOGS, query)

export const getPostStats = () => get<PostStats>(API_ENDPOINTS.ADMIN.BLOG_STATS)

export const getPostOptions = () => get<PostOptions>(API_ENDPOINTS.ADMIN.BLOG_OPTIONS)

export const searchAuthorDoctors = (q: string) => get<AuthorDoctor[]>(API_ENDPOINTS.ADMIN.BLOG_DOCTORS, { q })

export const getPost = (id: string) => get<Post>(API_ENDPOINTS.ADMIN.BLOG_DETAIL(id))

export const savePost = async (input: PostInput, id?: string) => {
	const res = id
		? await ApiService.put<Envelope<Saved>>(API_ENDPOINTS.ADMIN.BLOG_DETAIL(id), input)
		: await ApiService.post<Envelope<Saved>>(API_ENDPOINTS.ADMIN.BLOGS, input)
	return res.data
}

export const setPostStatus = async (id: string, status: PostStatus) => {
	const res = await ApiService.patch<Envelope<Saved>>(API_ENDPOINTS.ADMIN.BLOG_STATUS(id), { status })
	return res.data
}

export const deletePost = async (id: string) => {
	const res = await ApiService.delete<Envelope<unknown>>(API_ENDPOINTS.ADMIN.BLOG_DETAIL(id))
	return res.data
}
