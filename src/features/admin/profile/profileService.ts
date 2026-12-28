// src/features/admin/profile/profileService.ts
//
// The signed-in admin's own account: /api/admin/me.
import ApiService from '../../../services/apiService'
import { API_ENDPOINTS } from '../../../constants/apiUrls'

export interface AdminProfile {
	id: string
	name: string | null
	department: string | null
	email: string | null
	contact_number: string | null
	role: string
	avatar_url: string | null
	/** YYYY-MM-DD */
	member_since: string | null
	last_sign_in_at: string | null
}

export interface MyActivityRow {
	id: string
	action: string
	action_label: string
	target_type: string | null
	target_name: string | null
	target_ref: string | null
	subject_kind: string | null
	created_at: string
}

/** Fired after the name or department is saved, so the top bar can follow. */
export const ADMIN_PROFILE_CHANGED_EVENT = 'admin-profile-changed'

interface Reply<T> {
	success: boolean
	message: string
	data: T
}

/** GET /api/admin/me */
export const getAdminProfile = async () => {
	const res = await ApiService.get<Reply<AdminProfile>>(API_ENDPOINTS.ADMIN.ME, { suppressErrorToast: true })
	return res.data.data
}

export const updateAdminProfile = async (input: { name?: string; department?: string }) => {
	const res = await ApiService.patch<Reply<AdminProfile>>(API_ENDPOINTS.ADMIN.ME, input)
	window.dispatchEvent(new CustomEvent<AdminProfile>(ADMIN_PROFILE_CHANGED_EVENT, { detail: res.data.data }))
	return res.data
}

export const getMyActivity = async (limit = 10) => {
	const res = await ApiService.get<Reply<MyActivityRow[]>>(API_ENDPOINTS.ADMIN.MY_ACTIVITY, { params: { limit } })
	return res.data.data
}
