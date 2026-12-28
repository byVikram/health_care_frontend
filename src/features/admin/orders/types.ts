// src/features/admin/orders/types.ts
//
// Lab and medicine orders as the admin console gets them: counts only, never test or medicine names, reports or prescriptions.
// Times are Indian wall-clock times ('2026-12-26T10:00:00').

export type OrderKind = 'lab' | 'pharmacy'

export interface OrderRow {
	id: string
	/** What the patient sees on the order. */
	code: string
	status: string
	order_type: string
	/** Who the order is for. */
	patient_name: string | null
	/** The account holder, when the order is for a family member. */
	holder_name: string | null
	/** The account holder's patient record. */
	patient_id: string
	city: string | null
	partner: string | null
	counts: {
		tests?: number
		packages?: number
		medicines?: number
		units?: number
		need_prescription?: number
	}
	placed_at: string
	appointment_at: string | null
	expected_by: string | null
	amount: number | null
	payment_status: string
	/** The doctor of the consultation the order came from. */
	doctor_name: string | null
	/** Why someone should look at it. */
	attention: string | null
	can_cancel: boolean
}

export interface OrderDetail extends OrderRow {
	reference_id: string
	partner_status: string | null
	cancel_reason: string | null
	address: string | null
	state: string | null
	pincode: string | null
	patient: { name: string | null; gender: string | null; age: number | null; phone: string | null }
	timeline: { key: string; title: string; state: 'done' | 'current' | 'upcoming'; at?: string }[]
	activity: { at: string; source: string; status: string | null }[]
	visit: {
		appointment_id: string
		date: string
		mode: string
		doctor_id: string | null
		doctor_name: string | null
	} | null
	tracking_link: string | null
	can_refresh: boolean
	/** Lab orders. */
	collector?: { name: string; phone: string | null } | null
	reports?: { count: number; latest_at: string | null; fetch_status: string }
	/** Medicine orders. */
	delivery?: { name: string | null; phone: string | null } | null
	bill?: { items: number | null; delivery: number | null; discount: number | null }
	prescriptions?: { count: number; sent: number }
}

export interface OrderPage {
	items: OrderRow[]
	total: number
}

export interface OrderStats {
	total: number
	by_type: Record<string, number>
	/** All of them, however old. */
	needs_attention: number
	done: number
	cancelled: number
	bar: Record<string, number>
	partners: string[]
	cities: string[]
}

export interface OrderListParams {
	page?: number
	page_size?: number
	q?: string
	status?: string
	partner?: string
	city?: string
	source?: string
	order_type?: string
	date_from?: string
	date_to?: string
	/** order | collection | report */
	date_by?: string
	show?: string
	sort?: string
	order?: string
}
