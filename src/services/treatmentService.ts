// src/services/treatmentService.ts
import axios from 'axios'
import ApiService from './apiService'
import { API_ENDPOINTS } from '../constants/apiUrls'

/**
 * A patient's treatment / consultation record for a single appointment.
 * Mirrors PatientTreatment on the backend (app/models/patient.py) and is
 * created by the doctor during/after a consultation.
 */
export interface Treatment {
	id: string
	appointment_id: number
	vitals: Record<string, unknown> | null
	notes: string | null
	prescription_s3_key: string | null
	follow_up_date: string | null
	created_at: string
	/** Set once the doctor has submitted the notes: from then on they cannot change. */
	notes_submitted_at?: string | null
	/** A signed link (about 5 minutes) to the prescription image drawn from the submitted notes. */
	notes_image_url?: string | null
	/** The prescription as data, in the doctor's order; empty on a visit from before it was kept. */
	medicines?: PrescriptionMedicinePayload[]
	lab_items?: PrescriptionLabItemPayload[]
}

export interface PrescriptionMedicinePayload {
	/** "Metformin 500 mg": each strength is its own LabStack product. */
	medicine_name: string
	/** LabStack's catalogue id (LSD...), null for a medicine the doctor typed. */
	labstack_drug_id: string | null
	/** How much to take at each time of the day; 0 = not then. Halves in the apps, quarter steps accepted, up to 10. */
	dose_morning: number
	dose_afternoon: number
	dose_night: number
	food_timing: 'BEFORE_FOOD' | 'AFTER_FOOD'
	/** For how many days (a week is 7, a month 30); null = ongoing. */
	duration_days: number | null
}

export interface PrescriptionLabItemPayload {
	item_name: string
	/** Our own lab catalogue id, null for a test the doctor typed. */
	lab_catalogue_item_id: string | null
	item_type: 'TEST' | 'PACKAGE'
}

export interface PrescriptionPayload {
	medicines: PrescriptionMedicinePayload[]
	lab_items: PrescriptionLabItemPayload[]
}

interface TreatmentResponse {
	success: boolean
	message: string
	data: Treatment
}

/**
 * Fetch the treatment/consultation record for a given appointment (by the
 * appointment's public UUID). Returns `null` if the doctor hasn't recorded
 * a treatment for this appointment yet (backend responds 404) — this is an
 * expected state, not an error, since not every appointment has one.
 */
export async function getTreatmentByAppointment(appointmentId: string): Promise<Treatment | null> {
	try {
		const res = await ApiService.get<TreatmentResponse>(
			API_ENDPOINTS.TREATMENTS.GET_BY_APPOINTMENT(appointmentId),
			{ suppressErrorToast: true }
		)
		return res.data?.data ?? null
	} catch (err) {
		if (axios.isAxiosError(err) && err.response?.status === 404) {
			return null
		}
		throw err
	}
}

export interface SubmitNotesPayload {
	/** Typed (or dictated) notes, up to 5000 characters. */
	notes?: string
	/** Shown in the patient grid of the prescription, up to 300 characters. */
	diagnosis?: string
	/** The follow-up date ("YYYY-MM-DD", the clinic's calendar), saved with the notes in the same request. */
	follow_up_date?: string
	/** The medicines and tests as data (see consultationRx.buildPrescription): stored with the notes, final with them. */
	prescription?: PrescriptionPayload | null
}

/**
 * The assigned doctor submits the consultation notes (POST /api/treatments/appointment/{id}/notes). The server draws them onto
 * one prescription image, stores it privately and links it to the appointment's treatment record; the app sends no storage key.
 * The same request carries the follow-up date and the prescription (medicines and tests as data), the same as the mobile app's.
 * FINAL: a second submission, or any later edit of the notes, answers 409. Only a confirmed, checked-in or completed appointment
 * accepts notes (400 otherwise); the server's reason is shown by the shared API client.
 */
export async function submitConsultationNotes(
	appointmentId: string,
	payload: SubmitNotesPayload,
	/** `quiet`: a failure shows no error toast (the caller reads the status and says what it needs, e.g. 409 = already submitted). */
	options: { quiet?: boolean } = {}
): Promise<Treatment> {
	const form = new FormData()
	if (payload.notes?.trim()) form.append('notes', payload.notes.trim())
	if (payload.diagnosis?.trim()) form.append('diagnosis', payload.diagnosis.trim())
	if (payload.follow_up_date) form.append('follow_up_date', payload.follow_up_date)
	// The medicines and tests go ONLY here: the server draws them on the page, so they must not also be written into `notes`.
	if (payload.prescription && (payload.prescription.medicines.length || payload.prescription.lab_items.length)) {
		form.append('prescription', JSON.stringify(payload.prescription))
	}
	const res = await ApiService.post<TreatmentResponse>(
		API_ENDPOINTS.TREATMENTS.SUBMIT_NOTES(appointmentId),
		form,
		options.quiet ? { suppressErrorToast: true } : undefined
	)
	return res.data.data
}

/**
 * The doctor's follow-up date for a visit ("YYYY-MM-DD"), saved on the visit's treatment record: the same call the mobile app makes
 * (the record is created when the visit has none, else updated: the backend allows one record per appointment). The server also
 * schedules the patient's follow-up reminder from it, and it works after the notes are submitted (only the notes are final).
 */
export async function saveFollowUpDate(appointmentId: string, followUpDate: string): Promise<Treatment> {
	const existing = await getTreatmentByAppointment(appointmentId)
	if (existing) {
		const res = await ApiService.patch<TreatmentResponse>(
			API_ENDPOINTS.TREATMENTS.GET_BY_APPOINTMENT(appointmentId),
			{
				follow_up_date: followUpDate,
			}
		)
		return res.data.data
	}
	const res = await ApiService.post<TreatmentResponse>(API_ENDPOINTS.TREATMENTS.CREATE, {
		appointment_id: appointmentId,
		follow_up_date: followUpDate,
	})
	return res.data.data
}

/** A fresh signed link to the submitted prescription image, or null when none has been submitted yet (404). Ask again at every open. */
export async function getPrescriptionLink(appointmentId: string): Promise<string | null> {
	try {
		const res = await ApiService.get<{ success: boolean; data: { prescription_url: string } }>(
			API_ENDPOINTS.TREATMENTS.PRESCRIPTION(appointmentId),
			{ suppressErrorToast: true }
		)
		return res.data?.data?.prescription_url ?? null
	} catch (err) {
		if (axios.isAxiosError(err) && err.response?.status === 404) return null
		throw err
	}
}
