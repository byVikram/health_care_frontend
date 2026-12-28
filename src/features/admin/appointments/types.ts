// src/features/admin/appointments/types.ts
export interface AppointmentActionFlags {
	can_reschedule: boolean
	can_cancel: boolean
}

export interface AdminAppointmentItem {
	id: string
	public_id?: string
	appointment_date: string
	start_time: string
	end_time?: string
	mode?: string
	status: string
	fees?: number
	patient_id?: string
	patient_name?: string
	/** Who booked, when the consult is for a family member. */
	holder_id?: string | null
	holder_name?: string | null
	city?: string | null
	doctor_id?: string
	doctor_name?: string
	doctor_speciality?: string
	hospital_id?: string
	hospital_name?: string
	/** A no-show, a patient who has not arrived, or a consult not started well after its time. */
	attention?: boolean
	action?: AppointmentActionFlags
}

export interface AppointmentDetail extends AdminAppointmentItem {
	patient_phone: string | null
	hospital_address: string | null
	note: string | null
	timeline: { label: string; status: string; by: string | null; minutes_ago: number | null }[]
	prescription: { written: boolean; medicines: number; lab_tests: number }
}

export interface AppointmentStats {
	today: {
		total: number
		clinic: number
		video: number
		completed: number
		in_progress: number
		upcoming: number
		cancelled: number
	}
	needs_attention: number
	cancelled_week: { total: number; by_doctor: number }
	completed_week: number
	cities: string[]
}

export interface AppointmentListParams {
	q?: string
	patient_id?: string
	doctor_id?: string
	status?: string
	mode?: string
	city?: string
	date_from?: string
	date_to?: string
	show?: string
	sort?: string
	order?: string
	page?: number
	page_size?: number
}

export interface AppointmentPage {
	items: AdminAppointmentItem[]
	total: number
	page: number
	page_size: number
}

export interface ReschedulePayload {
	appointment_date: string
	start_time: string
	reason?: string
	hospital_id?: string
}

export type CancelReason = 'patient_asked' | 'provider_unavailable' | 'booked_by_mistake' | 'app_problem' | 'other'
