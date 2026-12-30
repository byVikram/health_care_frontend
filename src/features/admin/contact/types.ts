// src/features/admin/contact/types.ts
export interface ContactMessageItem {
	id: string
	name: string
	role: string
	topic: string
	/** OPEN waits for a reply; REPLIED has been answered. */
	status: string
	/** The clinic's own time: "2026-12-29T15:33:53". */
	received_at: string | null
	replied_at: string | null
	/** The admin who marked it replied (null when unknown or not replied). */
	replied_by: string | null
}

export interface ContactMessageStats {
	waiting: number
	replied: number
	total: number
	oldest_waiting_at: string | null
}

export interface ContactMessageDetail extends ContactMessageItem {
	email: string
	mobile: string | null
	/** What the person typed: it can hold health details. */
	message: string
}

export interface ContactMessagePage {
	items: ContactMessageItem[]
	total: number
	page: number
	page_size: number
}

export interface ContactMessageListParams {
	q?: string
	topic?: string
	role?: string
	status?: string
	date_from?: string
	date_to?: string
	sort?: string
	order?: string
	page?: number
	page_size?: number
}
