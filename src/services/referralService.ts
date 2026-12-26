// src/services/referralService.ts
import ApiService from './apiService'
import { API_ENDPOINTS } from '../constants/apiUrls'
import type {
	CreateReferralPayload,
	PendingReferral,
	PendingReferralsResponse,
	Referral,
	ReferralResponse,
	ReferralsListResponse,
	NotificationsResponse,
	AppNotification,
} from '../types/referral'

// ── Referral APIs ─────────────────────────────────────────────────────────────

/** `suppressErrorToast`: the caller shows the server's reason itself (a dialog), so the app-wide error toast stays off. */
export const createReferral = async (
	payload: CreateReferralPayload,
	options?: { suppressErrorToast?: boolean }
): Promise<Referral> => {
	const res = await ApiService.post<ReferralResponse>(API_ENDPOINTS.REFERRALS.CREATE, payload, options)
	return res.data.data
}

/** The open referrals made for this patient and their family. A failure shows no toast: the callers carry on without it. */
export const getPendingReferrals = async (): Promise<PendingReferral[]> => {
	const res = await ApiService.get<PendingReferralsResponse>(API_ENDPOINTS.REFERRALS.PENDING, {
		suppressErrorToast: true,
	})
	return Array.isArray(res.data?.data) ? res.data.data : []
}

/** "Dr. Meena Rao" from "Meena Rao" or "Dr. Meena Rao"; "your doctor" when there is no name. */
export const drName = (name?: string | null) => {
	const trimmed = (name ?? '').trim()
	if (!trimmed) return 'your doctor'
	return /^dr\.?\s/i.test(trimmed) ? trimmed : `Dr. ${trimmed}`
}

export const getReferralsSent = async (): Promise<Referral[]> => {
	const res = await ApiService.get<ReferralsListResponse>(API_ENDPOINTS.REFERRALS.SENT)
	return res.data.data
}

export const getReferralsReceived = async (): Promise<Referral[]> => {
	const res = await ApiService.get<ReferralsListResponse>(API_ENDPOINTS.REFERRALS.RECEIVED)
	return res.data.data
}

export const getReferralDetail = async (id: string): Promise<Referral> => {
	const res = await ApiService.get<ReferralResponse>(API_ENDPOINTS.REFERRALS.DETAIL(id))
	return res.data.data
}

// ── Notification APIs ─────────────────────────────────────────────────────────

export const getNotifications = async (unread_only = false): Promise<AppNotification[]> => {
	const res = await ApiService.getWithParams<NotificationsResponse>(API_ENDPOINTS.NOTIFICATIONS.LIST, {
		unread_only,
	})
	return res.data.data
}

export const markNotificationRead = async (id: string): Promise<AppNotification> => {
	const res = await ApiService.patch<{ success: boolean; message: string; data: AppNotification }>(
		API_ENDPOINTS.NOTIFICATIONS.MARK_READ(id),
		{ is_read: true }
	)
	return res.data.data
}
