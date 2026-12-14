// src/features/medical-records/medicalRecordsService.ts
//
// The patient's medical records on the backend (app/patients/records_service.py), the same calls the mobile app makes: a person's list
// (what they uploaded plus the prescription of each visit, in one list), one record with a signed link to its file, the upload and the
// delete. The upload is ONE multipart request carrying the record and its file; no storage key is sent or returned.
//
// Every call here turns off the app-wide error toast (`suppressErrorToast`): the page shows the server's reason where the person is
// looking (inside the upload dialog, on the list) instead of a toast on top of it.
import { isAxiosError } from 'axios'
import { API_ENDPOINTS } from '../../constants/apiUrls'
import ApiService from '../../services/apiService'
import type { MedicalRecord, RecordApi, RecordLink, UploadDraft } from './medicalRecordsTypes'

type Envelope<T> = { success: boolean; message?: string; data: T }

/** The server's largest page (`limit` on GET /api/patients/records). */
const PAGE_SIZE = 200
/** A safety stop for the paging loop: 10 pages is 2000 records. */
const MAX_PAGES = 10

/** The upload limits the server enforces (a real PDF, JPG, PNG or WEBP, from its content; 20 MB). */
export const UPLOAD_MAX_BYTES = 20 * 1024 * 1024
export const UPLOAD_ACCEPT = 'application/pdf,image/jpeg,image/png,image/webp'

/**
 * A person's records, newest first: their uploads and the prescription of each visit (their file carries no link: open a record for
 * those). Leave `patientPublicId` out for the signed-in patient, pass a family member's id for theirs. The server answers in pages, so
 * this asks for the next one until a short page comes back.
 */
export const listRecords = async (patientPublicId?: string): Promise<RecordApi[]> => {
	const records: RecordApi[] = []
	for (let page = 0; page < MAX_PAGES; page++) {
		const res = await ApiService.getWithParams<Envelope<RecordApi[]>>(
			API_ENDPOINTS.PATIENT.RECORDS,
			{ patient_public_id: patientPublicId, limit: PAGE_SIZE, offset: page * PAGE_SIZE },
			{ suppressErrorToast: true }
		)
		const batch = res.data.data ?? []
		records.push(...batch)
		if (batch.length < PAGE_SIZE) break
	}
	return records
}

/** One record with a signed link (`file.url`, about 5 minutes) to its file. */
export const getRecord = async (recordId: string): Promise<RecordApi> => {
	const res = await ApiService.get<Envelope<RecordApi>>(API_ENDPOINTS.PATIENT.RECORD_BY_ID(recordId), {
		suppressErrorToast: true,
	})
	return res.data.data
}

/** Delete a record the patient uploaded (the server refuses one a doctor or a lab made, and anyone else's). */
export const deleteRecord = async (recordId: string): Promise<void> => {
	await ApiService.delete(API_ENDPOINTS.PATIENT.RECORD_BY_ID(recordId), { suppressErrorToast: true })
}

/** The server no longer has this record (already deleted, here or on another device): nothing is left to delete or open. */
export const isRecordGone = (error: unknown): boolean => isAxiosError(error) && error.response?.status === 404

/**
 * Upload a record. `patientPublicId` is a family member's id; leave it out for the signed-in patient (the server then uses the caller),
 * so "self" never depends on the page knowing the patient's own id.
 */
export const createRecord = async (draft: UploadDraft, patientPublicId?: string): Promise<RecordApi> => {
	const form = new FormData()
	form.append('kind', draft.kind)
	form.append('record_date', draft.date)
	if (patientPublicId) form.append('patient_public_id', patientPublicId)
	form.append('file', draft.file)
	// no Content-Type here: the browser adds multipart/form-data with its boundary
	const res = await ApiService.post<Envelope<RecordApi>>(API_ENDPOINTS.PATIENT.RECORDS, form, {
		suppressErrorToast: true,
	})
	return res.data.data
}

/** A fresh signed link to a visit's prescription image, or null when none has been submitted. */
const getPrescriptionLink = async (appointmentPublicId: string): Promise<string | null> => {
	try {
		const res = await ApiService.get<Envelope<{ prescription_url?: string | null }>>(
			API_ENDPOINTS.TREATMENTS.PRESCRIPTION(appointmentPublicId),
			{ suppressErrorToast: true }
		)
		return res.data.data?.prescription_url ?? null
	} catch (error) {
		if (isRecordGone(error)) return null
		throw error
	}
}

/** The record's file with a fresh signed link (a visit's prescription image, or the upload's file), or null when it has none. */
export async function recordFile(record: Pick<MedicalRecord, 'id' | 'appointmentId'>): Promise<RecordLink | null> {
	if (record.appointmentId) {
		const url = await getPrescriptionLink(record.appointmentId)
		return url ? { contentType: null, url } : null
	}
	const { file } = await getRecord(record.id)
	return file?.url ? { contentType: file.content_type, url: file.url } : null
}

/** The server's reason for a failed call ("File is too large (max 20 MB for report)"), or a plain one for a network problem. */
export function recordsErrorMessage(error: unknown): string {
	if (isAxiosError(error)) {
		const data = error.response?.data as { message?: unknown; detail?: unknown } | undefined
		if (typeof data?.message === 'string' && data.message) return data.message
		if (typeof data?.detail === 'string' && data.detail) return data.detail
		if (!error.response) return 'Check your connection and try again.'
	}
	return 'Something went wrong. Please try again.'
}
