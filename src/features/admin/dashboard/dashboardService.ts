// src/features/admin/dashboard/dashboardService.ts
import ApiService from '../../../services/apiService'
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import type { DashboardOverview, Insights, OfficerDashboard } from './types'

/** GET /api/admin/dashboard/overview */
export const getDashboardOverview = async () => {
	const res = await ApiService.get<{ success: boolean; data: DashboardOverview }>(
		API_ENDPOINTS.ADMIN.DASHBOARD_OVERVIEW,
		{ suppressErrorToast: true }
	)
	return res.data.data
}

/** GET /api/admin/dashboard/officer */
export const getOfficerDashboard = async () => {
	const res = await ApiService.get<{ success: boolean; data: OfficerDashboard }>(
		API_ENDPOINTS.ADMIN.DASHBOARD_OFFICER,
		{ suppressErrorToast: true }
	)
	return res.data.data
}

/** GET /api/admin/dashboard/insights */
export const getDashboardInsights = async (from: string, to: string) => {
	const res = await ApiService.get<{ success: boolean; data: Insights }>(API_ENDPOINTS.ADMIN.DASHBOARD_INSIGHTS, {
		params: { date_from: from, date_to: to },
		suppressErrorToast: true,
	})
	return res.data.data
}
