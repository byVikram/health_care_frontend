// Admin management: the admins who can sign in to the console (/api/admin/sub-admins, super admin only).
import ApiService from '../../../services/apiService'
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import type { InvitableAdminRole } from '../../../constants/constants'

export type AdminStatus = 'active' | 'invited' | 'suspended'

export interface AdminRow {
	/** The public id. */
	id: string
	public_id: string
	user_id: number
	name: string | null
	email: string | null
	contact_number: string | null
	role: string
	department: string | null
	avatar_url: string | null
	is_suspended: boolean
	status: AdminStatus
	/** null: has never signed in. */
	last_active_minutes_ago: number | null
	is_you: boolean
	/** False for a super admin and for yourself. */
	can_manage: boolean
}

export interface AdminListResult {
	items: AdminRow[]
	total: number
	/** Every admin, whatever is filtered. */
	total_admins: number
}

export interface InviteInput {
	name: string
	email: string
	contact_number: string
	role: InvitableAdminRole
	department?: string
}

interface Reply<T> {
	success: boolean
	message: string
	data: T
}

export const listAdmins = async (params: Record<string, string | number | undefined>) => {
	const res = await ApiService.get<Reply<AdminListResult>>(API_ENDPOINTS.ADMIN.SUB_ADMINS, { params })
	return res.data.data
}

export const inviteAdmin = async (input: InviteInput) => {
	const res = await ApiService.post<Reply<AdminRow>>(API_ENDPOINTS.ADMIN.SUB_ADMINS, input)
	return res.data
}

type Managed = AdminRow & { released_applications: number }

export const changeAdminRole = async (publicId: string, role: InvitableAdminRole) => {
	const res = await ApiService.patch<Reply<Managed>>(API_ENDPOINTS.ADMIN.SUB_ADMIN(publicId), { role })
	return res.data
}

export const setAdminSuspended = async (publicId: string, isSuspended: boolean) => {
	const res = await ApiService.patch<Reply<Managed>>(API_ENDPOINTS.ADMIN.SUB_ADMIN_STATUS(publicId), {
		is_suspended: isSuspended,
	})
	return res.data
}

export const resendAdminInvite = async (publicId: string) => {
	const res = await ApiService.post<Reply<null>>(API_ENDPOINTS.ADMIN.SUB_ADMIN_INVITE(publicId), {})
	return res.data
}

export const cancelAdminInvite = async (publicId: string) => {
	const res = await ApiService.delete<Reply<null>>(API_ENDPOINTS.ADMIN.SUB_ADMIN_INVITE(publicId))
	return res.data
}
