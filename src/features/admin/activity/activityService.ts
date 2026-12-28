// The activity log: GET /api/admin/audits/operational-logs (super admin only).
import ApiService from '../../../services/apiService'
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import type { OperationalLogItem } from '../adminService'

interface Reply<T> {
	success: boolean
	message: string
	data: T
}

export const listActivity = async (params: Record<string, string | number | undefined>) => {
	const res = await ApiService.get<Reply<{ items: OperationalLogItem[]; total: number }>>(
		API_ENDPOINTS.ADMIN.OPERATIONAL_LOGS,
		{ params }
	)
	return res.data.data
}

export const listActivityActions = async () => {
	const res = await ApiService.get<Reply<{ value: string; label: string }[]>>(API_ENDPOINTS.ADMIN.AUDIT_ACTIONS)
	return res.data.data
}
