// src/features/admin/contact/contactService.ts
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import ApiService from '../../../services/apiService'
import type { Envelope } from '../shared/people/peopleTypes'
import type {
	ContactMessageDetail,
	ContactMessageItem,
	ContactMessageListParams,
	ContactMessagePage,
	ContactMessageStats,
} from './types'

export const listContactMessages = async (params: ContactMessageListParams = {}) => {
	const set = Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ''))
	const res = await ApiService.getWithParams<Envelope<ContactMessagePage>>(API_ENDPOINTS.ADMIN.CONTACT_MESSAGES, set)
	return res.data.data
}

/** Opening one message is written to the audit log by the server. */
export const getContactMessage = async (id: string) => {
	const res = await ApiService.get<Envelope<ContactMessageDetail>>(API_ENDPOINTS.ADMIN.CONTACT_MESSAGE(id))
	return res.data.data
}

export const getContactMessageStats = async () => {
	const res = await ApiService.get<Envelope<ContactMessageStats>>(API_ENDPOINTS.ADMIN.CONTACT_MESSAGE_STATS)
	return res.data.data
}

/** Marks a message replied (true) or takes that back (false). The reply itself is sent from the admin's own mail app. */
export const setContactMessageReplied = async (id: string, replied: boolean) => {
	const res = await ApiService.patch<Envelope<ContactMessageItem>>(API_ENDPOINTS.ADMIN.CONTACT_MESSAGE(id), {
		replied,
	})
	return res.data.data
}
