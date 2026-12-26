// src/features/admin/profile/profileService.ts
import ApiService from '../../../services/apiService'
import { API_ENDPOINTS } from '../../../constants/apiUrls'

export interface AdminProfile {
	id: string
	name: string | null
	department: string | null
	email: string | null
	contact_number: string | null
	role: string
}

/** GET /api/admin/me */
export const getAdminProfile = async () => {
	const res = await ApiService.get<{ success: boolean; data: AdminProfile }>(API_ENDPOINTS.ADMIN.ME, {
		suppressErrorToast: true,
	})
	return res.data.data
}
