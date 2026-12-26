// src/features/doctor/doctorService.ts
import ApiService from '../../services/apiService'
import axios from 'axios'
import dayjs from 'dayjs'
import { API_ENDPOINTS } from '../../constants/apiUrls'
import { AppointmentsResponse } from '../../types/appointment'
import { DoctorSearchResponse } from '../../types/doctor-search'
import { DoctorDetailResponse } from '../../types/doctor-detail'
import { SpecialitiesResponse, SymptomsResponse } from '../../types/speciality'
import {
	DoctorProfileApiResponse,
	DoctorProfileApiData,
	DoctorProfileApiHospital,
	DoctorProfileApiAvailability,
} from '../../types/doctor-profile-api'
import {
	DoctorProfile,
	DoctorAchievementItem,
	DoctorAchievementType,
	DoctorHospitalHours,
	WeeklyAvailability,
} from '../../types/doctor-profile'
import { SlotGroup } from '../../components/common/DateSlotPicker/DateSlotPicker'

export interface AppointmentParams {
	page?: number
	limit?: number
	appointment_date?: string
	search?: string
	hospital_id?: string
	status?: string
	appSearch?: string
	variant?: 'all' | 'upcoming'
}

export interface DoctorSearchParams {
	page?: number
	limit?: number
	search?: string
	speciality_id?: string
	consultation_type?: 'clinic' | 'video' | 'all'
	min_rating?: number
	max_price?: number
	/** 'clinic_visit' | 'video_call': only doctors who offer it. */
	appointment_mode?: 'clinic_visit' | 'video_call'
	gender?: 'female' | 'male'
	/** Only doctors with a bookable slot left today. */
	available_today?: boolean
	/** Only doctors with a bookable slot today, tomorrow or on any of the next 7 days. */
	available_when?: 'today' | 'tomorrow' | 'week'
	min_experience?: number
	/** Spoken languages, comma separated: 'Hindi,Kannada'; a doctor matches any. */
	language?: string
	/** Fee bands, comma separated: '0-499,801-'. */
	fee_range?: string
	/** Also return each doctor's next free times (next_slots), for the cards of the page. */
	include_slots?: boolean
	sort?: string
	latitude?: number
	longitude?: number
	nearby?: boolean
	radius?: number
	/** Leave the signed-in doctor out of the list (the refer picker). */
	exclude_self?: boolean
}

export interface CreateAppointmentPayload {
	doctor_id: string
	hospital_id?: string
	appointment_mode: 'clinic_visit' | 'video_call'
	appointment_date: string
	start_time: string
	patient_id?: string
	consent_version_id: string
}

export interface CreateAppointmentResponse {
	success: boolean
	message: string
	data?: unknown
}

export const getAppointments = async (params?: AppointmentParams): Promise<AppointmentsResponse> => {
	const res = await ApiService.getWithParams<AppointmentsResponse>(
		API_ENDPOINTS.APPOINTMENTS.GET,
		(params ?? {}) as Record<string, unknown>
	)
	return res.data
}

export const createAppointment = async (payload: CreateAppointmentPayload): Promise<CreateAppointmentResponse> => {
	// suppressErrorToast: the payment page shows the server's reason itself, next to the button (a toast as well would say it twice).
	const res = await ApiService.post<CreateAppointmentResponse>(API_ENDPOINTS.APPOINTMENTS.CREATE, payload, {
		suppressErrorToast: true,
	})
	return res.data
}

export const getDoctors = async (params?: DoctorSearchParams, signal?: AbortSignal): Promise<DoctorSearchResponse> => {
	const res = await ApiService.getWithParams<DoctorSearchResponse>(
		API_ENDPOINTS.DOCTORS.SEARCH,
		(params ?? {}) as Record<string, unknown>,
		{ signal }
	)
	return res.data
}

export const getDoctorById = async (
	id: string,
	latitude?: number,
	longitude?: number,
	signal?: AbortSignal
): Promise<DoctorDetailResponse> => {
	const params: Record<string, unknown> = {}
	if (latitude !== undefined) params.latitude = latitude
	if (longitude !== undefined) params.longitude = longitude
	const res = await ApiService.getWithParams<DoctorDetailResponse>(API_ENDPOINTS.DOCTORS.DETAIL(id), params, {
		signal,
	})
	return res.data
}

export const getSpecialities = async (): Promise<SpecialitiesResponse> => {
	const res = await ApiService.get<SpecialitiesResponse>(API_ENDPOINTS.SPECIALITIES.LIST)
	return res.data
}

export const getSymptoms = async (): Promise<SymptomsResponse> => {
	const res = await ApiService.get<SymptomsResponse>(API_ENDPOINTS.SPECIALITIES.SYMPTOMS)
	return res.data
}

export type ApiAvailabilityMode = 'clinic_visit' | 'video_call'

export interface AvailabilityModeBlock {
	appointment_mode?: ApiAvailabilityMode
	sessions?: SlotGroup[]
}

export interface AvailabilityResponse {
	data?: SlotGroup[] | AvailabilityModeBlock[]
}

export type DoctorAvailabilityResponse = SlotGroup[] | AvailabilityModeBlock[] | AvailabilityResponse

export const isAvailabilityModeBlock = (item: unknown): item is AvailabilityModeBlock =>
	typeof item === 'object' && item !== null && ('appointment_mode' in item || 'sessions' in item)

export const getAvailabilityModeBlocks = (response: DoctorAvailabilityResponse): AvailabilityModeBlock[] => {
	const items = Array.isArray(response) ? response : Array.isArray(response.data) ? response.data : []
	return items.filter(isAvailabilityModeBlock)
}

export const getDoctorAvailability = async (params: {
	doctor_id?: string
	hospital_id: number | string
	date: string
}): Promise<DoctorAvailabilityResponse> => {
	const res = await ApiService.getWithParams<DoctorAvailabilityResponse>(
		API_ENDPOINTS.DOCTORS.AVAILABILITY,
		params as Record<string, unknown>
	)
	return res.data
}

export interface ActiveConsentResponse {
	success: boolean
	data: {
		id: string
		version: string
		content: { points: string[] } | string
		is_active: boolean
	}
}

export const getActiveConsent = async (): Promise<ActiveConsentResponse['data']> => {
	const res = await ApiService.get<ActiveConsentResponse>(API_ENDPOINTS.APPOINTMENTS.ACTIVE_CONSENT)
	return res.data.data
}

export interface DoctorStatusResponse {
	success: boolean
	data: {
		profile_completed: boolean
		is_verified: boolean
	}
}

export const getDoctorStatus = async (): Promise<DoctorStatusResponse['data']> => {
	try {
		const res = await ApiService.get<DoctorStatusResponse>(API_ENDPOINTS.DOCTOR_PROFILE.STATUS, {
			suppressErrorToast: true,
		})
		return res.data.data
	} catch (error) {
		if (axios.isAxiosError(error) && error.response?.status === 404) {
			return {
				profile_completed: true,
				is_verified: true,
			}
		}

		throw error
	}
}

// ── Slot overrides ────────────────────────────────────────────────────────────

export interface SlotOverridePayload {
	hospital_id?: string | null
	date: string // "YYYY-MM-DD"
	start_time: string // "HH:MM"
	end_time: string // "HH:MM"
	is_blocked: boolean
	reason?: string
}

export interface SlotOverrideBatchPayload {
	hospital_id?: string | null
	date: string // "YYYY-MM-DD"
	slots: Array<{
		start_time: string // "HH:MM"
		end_time: string // "HH:MM"
		is_blocked: boolean
	}>
	reason?: string
	appointment_mode?: string
	/** The appointments the doctor was shown and agreed to cancel (blocking time cancels what is booked in it); the save is refused (409) without them. */
	confirmed_appointment_ids?: string[]
}

export interface SlotOverrideResponse {
	success: boolean
	message: string
}

export const createSlotOverride = async (payload: SlotOverridePayload): Promise<SlotOverrideResponse> => {
	const res = await ApiService.post<SlotOverrideResponse>(API_ENDPOINTS.DOCTORS.OVERRIDES, payload)
	return res.data
}

export const createSlotOverrideBatch = async (payload: SlotOverrideBatchPayload): Promise<SlotOverrideResponse> => {
	const res = await ApiService.post<SlotOverrideResponse>(API_ENDPOINTS.DOCTORS.OVERRIDES, payload)
	return res.data
}

/** A booking that falls inside the time a doctor is about to block. */
export interface SlotOverridePreviewItem {
	id: string
	date: string // "YYYY-MM-DD"
	patient_name: string | null
	start_time: string // "HH:MM"
	end_time: string // "HH:MM"
	appointment_mode: string
}

/** Who saving this date would cancel: the accepted appointments, and the requests still waiting for the doctor. */
export interface SlotOverridePreview {
	date: string // "YYYY-MM-DD"
	accepted: SlotOverridePreviewItem[]
	requests: SlotOverridePreviewItem[]
	/** Already at the clinic in that time: NOT cancelled. */
	checked_in: SlotOverridePreviewItem[]
}

/** The ids a save has to confirm: every appointment it would cancel (the checked-in ones are not cancelled). */
export const idsToCancel = (p: SlotOverridePreview): string[] => [...p.accepted, ...p.requests].map((i) => i.id)

/** One preview of several dates (the single-slot view saves one request per clinic and date). */
export const mergeOverridePreviews = (list: SlotOverridePreview[]): SlotOverridePreview => ({
	date: list[0]?.date ?? '',
	accepted: list.flatMap((p) => p.accepted),
	requests: list.flatMap((p) => p.requests),
	checked_in: list.flatMap((p) => p.checked_in),
})

/** Nothing is saved or cancelled: it only lists what saving the same payload would cancel. */
export const previewSlotOverride = async (payload: SlotOverrideBatchPayload): Promise<SlotOverridePreview> => {
	const res = await ApiService.post<{ data: SlotOverridePreview }>(API_ENDPOINTS.DOCTORS.OVERRIDES_PREVIEW, payload)
	return res.data.data
}

/** One saved override of a date: a blocked window (time off) or extra hours (special hours) for a clinic and visit type. */
export interface SlotOverrideItem {
	id: number
	hospital_id: number | null
	hospital_public_id: string | null
	appointment_mode: string
	date: string // "YYYY-MM-DD"
	start_time: string // "HH:MM:SS"
	end_time: string // "HH:MM:SS"
	is_blocked: boolean
	reason?: string | null
}

export const getSlotOverrides = async (): Promise<SlotOverrideItem[]> => {
	const res = await ApiService.get<{ data: SlotOverrideItem[] }>(API_ENDPOINTS.DOCTORS.OVERRIDES)
	return res.data?.data ?? []
}

export const deleteSlotOverride = async (overrideId: number): Promise<void> => {
	await ApiService.delete(`${API_ENDPOINTS.DOCTORS.OVERRIDES}/${overrideId}`)
}

// -- Doctor profile -------------------------------------------------------------
export const getDoctorProfile = async (): Promise<DoctorProfileApiResponse> => {
	const res = await ApiService.get<DoctorProfileApiResponse>(API_ENDPOINTS.DOCTOR_PROFILE.DETAILS)
	return res.data
}

export const updatePersonalDetails = async (data: Record<string, unknown>) => {
	const res = await ApiService.patch(API_ENDPOINTS.DOCTOR_PROFILE.PERSONAL_DETAILS, data)
	return res.data
}

export interface ProfessionalDetailsFiles {
	/** Index-aligned with `data.degrees`: the newly picked certificate for that degree, if any. */
	degreeCertificates?: (File | null | undefined)[]
	registrationProof?: File | null
	/** Government ID files by ID type code (`pan_card`, `aadhaar`, ...): sent as `identity_document_<type>`; a type sent again replaces the earlier file. */
	identityDocuments?: Record<string, File>
}

/**
 * Saves the professional details. Without files this is the plain JSON update; with files it is one multipart
 * request (`payload` + `degree_certificate_<ref>` / `registration_proof`), so the details and the files are saved
 * together. The app never sends a storage key: the server stores the files and links them.
 */
export const updateProfessionalDetails = async (data: Record<string, unknown>, files?: ProfessionalDetailsFiles) => {
	const certificates = files?.degreeCertificates ?? []
	const registrationProof = files?.registrationProof
	const identityDocuments = Object.entries(files?.identityDocuments ?? {})
	if (!registrationProof && !certificates.some(Boolean) && identityDocuments.length === 0) {
		const res = await ApiService.patch(API_ENDPOINTS.DOCTOR_PROFILE.PROFESSIONAL_DETAILS, data)
		return res.data
	}

	const degrees = (data.degrees as Record<string, unknown>[] | undefined)?.map((d, i) =>
		certificates[i] ? { ...d, ref: `d${i}` } : d
	)
	const form = new FormData()
	form.append('payload', JSON.stringify({ ...data, ...(degrees && { degrees }) }))
	certificates.forEach((file, i) => {
		if (file) form.append(`degree_certificate_d${i}`, file)
	})
	if (registrationProof) form.append('registration_proof', registrationProof)
	identityDocuments.forEach(([type, file]) => form.append(`identity_document_${type}`, file))
	const res = await ApiService.patch(API_ENDPOINTS.DOCTOR_PROFILE.PROFESSIONAL_DETAILS, form)
	return res.data
}

/** What the server holds for the Professional details screen: the ID documents with their review status, the ID types to choose from, and the review status of the registration proof and each certificate. */
export interface ProfessionalDetailsServer {
	registration_status?: string | null
	identity_documents?: { type: string; label: string; url: string | null; status: string | null }[]
	identity_document_types?: { code: string; label: string }[]
	degrees?: { id: number; certificate_status?: string | null }[]
}

export const getProfessionalDetails = async (): Promise<ProfessionalDetailsServer> => {
	const res = await ApiService.get<{ data: ProfessionalDetailsServer }>(
		API_ENDPOINTS.DOCTOR_PROFILE.PROFESSIONAL_DETAILS
	)
	return res.data?.data ?? {}
}

export const updateAdditionalDetails = async (data: Record<string, unknown>) => {
	const res = await ApiService.patch(API_ENDPOINTS.DOCTOR_PROFILE.ADDITIONAL_DETAILS, data)
	return res.data
}

// Maps API response -> DoctorProfile (used by DoctorProfilePage)
const DAY_MAP: Record<number, keyof DoctorProfile['availability']> = {
	0: 'sunday',
	1: 'monday',
	2: 'tuesday',
	3: 'wednesday',
	4: 'thursday',
	5: 'friday',
	6: 'saturday',
}

export const mapDoctorProfileApi = (data: DoctorProfileApiData): DoctorProfile => {
	// Build availability: day_of_week -> slot_time[]
	const availability: DoctorProfile['availability'] = {
		sunday: [],
		monday: [],
		tuesday: [],
		wednesday: [],
		thursday: [],
		friday: [],
		saturday: [],
	}

	if (Array.isArray(data?.availability)) {
		data.availability.forEach((slot: DoctorProfileApiAvailability) => {
			const dayKey = DAY_MAP[slot.day_of_week]
			if (dayKey && slot.is_active && slot.slot_time) {
				const [h, m] = slot.slot_time.split(':').map(Number)
				const suffix = h >= 12 ? 'PM' : 'AM'
				const hour = h > 12 ? h - 12 : h === 0 ? 12 : h
				const timeStr = `${String(hour).padStart(2, '0')}:${String(m || 0).padStart(2, '0')}${suffix}`
				availability[dayKey].push(timeStr)
			}
		})
	}

	// Build hospitals — include all appointment-rules fields
	const hospitals: DoctorProfile['hospitals'] = Array.isArray(data?.hospitals)
		? data.hospitals.map((h: DoctorProfileApiHospital) => ({
				id: h.hospital?.id ?? h.id,
				name: h.hospital?.name ?? '',
				location: h.hospital?.address ?? '',
				fullAddress: h.hospital?.address ?? '',
				isPrimary: h.is_primary ?? false,
				video_consultation_fee: h.hospital?.video_consultation_fee ?? 0,
				clinic_consultation_fee: h.hospital?.clinic_consultation_fee ?? 0,
				phone_number: h.hospital?.contact_number ?? '',
				free_followup_validity_days:
					h.appointment_rules?.free_followup_validity_days ?? h.free_followup_validity_days ?? 7,
				reschedule_allowed_until_hours:
					h.appointment_rules?.reschedule_allowed_until_hours ?? h.reschedule_allowed_until_hours ?? 2,
				allow_pay_later: h.appointment_rules?.allow_pay_later ?? h.allow_pay_later ?? false,
			}))
		: []

	const pd = data?.personal_details
	const prof = data?.professional_details

	return {
		id: '',
		specialization: prof?.specialities?.[0]?.label ?? '',
		personal: {
			name: pd?.name ?? '',
			contactNumber: pd?.contact_number ?? '',
			contactVerified: false,
			email: pd?.email ?? '',
			emailVerified: false,
			gender: pd?.gender ?? '',
			dateOfBirth: pd?.date_of_birth ? dayjs(pd.date_of_birth, 'YYYY-MM-DD').format('DD/MM/YYYY') : '',
			location: pd?.location ?? '',
			instagram: pd?.social_media_handles?.instagram ?? '',
			facebook: pd?.social_media_handles?.facebook ?? '',
			twitter: pd?.social_media_handles?.twitter ?? '',
			avatar: pd?.avatar_s3_key ?? '',
			languages: pd?.languages ?? [],
		},
		professional: {
			specialization_id: prof?.specialities?.[0]?.id ?? '',
			specialization_label: prof?.specialities?.[0]?.label ?? '',
			experience: prof?.experience_years != null ? String(prof.experience_years) : '',
			degree: prof?.degree ?? '',
			college: prof?.college ?? '',
			yearOfPassing: prof?.year_of_passing ?? '',
			qualificationProof: prof?.qualification_proof_s3_key ?? '',
			degrees: Array.isArray(prof?.degrees)
				? prof.degrees.map((d) => ({
						id: d.id,
						degree: d.degree,
						specialization: d.specialization || '',
						college: d.college,
						yearOfPassing: d.year_of_passing,
						qualificationProof: d.degree_certificate || d.qualification_proof_s3_key || '',
					}))
				: [],
			registrationNumber: prof?.registration_number ?? '',
			registrationProof: prof?.registration_proof ?? prof?.registration_proof_s3_key ?? '',
			about: prof?.about ?? '',
		},
		hospitals,
		availability,
		additionalDetail: {
			treatments: data?.additionalDetail?.treatments ?? [],
			areas_of_expertise: data?.additionalDetail?.areas_of_expertise ?? [],
		},
	}
}

// -- Favourite doctors ---------------------------------------------------------

export interface FavouriteDoctor {
	id: string
	name: string
	is_verified: boolean
	avatar_s3_key: string | null
	location: string | null
	experience_years: number | null
	specialities: string[]
}

export const getAreaOfExpertise = async () => {
	const res = await ApiService.get(API_ENDPOINTS.AREA_OF_EXPERTISE.LIST)
	return res.data
}

export const getTreatmentOfferings = async () => {
	const res = await ApiService.get(API_ENDPOINTS.TREATMENT_OFFERINGS.LIST)
	return res.data
}

export interface FavouritesResponse {
	success: boolean
	message: string
	data: {
		favourites: FavouriteDoctor[]
		favourite_ids: string[]
	}
}

export interface ToggleFavouriteResponse {
	success: boolean
	message: string
	data: {
		action: 'added' | 'removed'
		favourite_ids: string[]
	}
}

/** The signed-in doctor's saved doctors. `quiet`: a failure shows no error toast (the caller copes without them). */
export const getFavouriteDoctors = async (quiet = false): Promise<FavouritesResponse> => {
	const res = await ApiService.get<FavouritesResponse>(
		API_ENDPOINTS.DOCTORS_FAVOURITES.GET,
		quiet ? { suppressErrorToast: true } : undefined
	)
	return res.data
}

/** Adds the doctor to the signed-in doctor's saved doctors, or removes them. `quiet`: a failure shows no error toast (the caller shows it). */
export const toggleFavouriteDoctor = async (publicId: string, quiet = false): Promise<ToggleFavouriteResponse> => {
	const res = await ApiService.post<ToggleFavouriteResponse>(
		API_ENDPOINTS.DOCTORS_FAVOURITES.TOGGLE(publicId),
		{},
		quiet ? { suppressErrorToast: true } : undefined
	)
	return res.data
}

// -- Patient Favourite doctors ---------------------------------------------------------

export const getPatientFavouriteDoctors = async (): Promise<FavouritesResponse> => {
	const res = await ApiService.get<FavouritesResponse>(API_ENDPOINTS.PATIENT.FAVOURITES)
	return res.data
}

export const togglePatientFavouriteDoctor = async (publicId: string): Promise<ToggleFavouriteResponse> => {
	const res = await ApiService.post<ToggleFavouriteResponse>(API_ENDPOINTS.PATIENT.TOGGLE_FAVOURITE(publicId), {})
	return res.data
}

// -- Hospitals ---------------------------------------------------------

export interface CreateHospitalPayload {
	name: string
	phone_number?: string
	full_address?: string
	video_consultation_fee?: string
	offline_consultation_fee?: string
	is_primary?: boolean
	/** Booking rules saved with the new hospital (the server defaults to 7 days, 2 hours, pay later off). */
	appointment_rules?: {
		free_followup_validity_days?: number
		reschedule_allowed_until_hours?: number
		allow_pay_later?: boolean
	}
}

export interface CreateHospitalResponse {
	message: string
	data: {
		hospital_id: string
		public_id: string
	}
}

export interface UpdateHospitalPayload {
	hospital_id: string
	// Hospital table fields
	name?: string
	full_address?: string
	phone_number?: string
	// DoctorHospital link fields
	is_primary?: boolean
	video_consultation_fee?: string
	offline_consultation_fee?: string
	available_days?: string[]
	working_hours?: string
	free_followup_validity_days?: number
	reschedule_allowed_until_hours?: number
	allow_pay_later?: boolean
}

export interface AvailabilitySlot {
	start_time: string
	end_time: string
	slot_duration: number
	buffer_time: number
}

export interface UpdateAvailabilityPayload {
	hospital_id: string
	day_of_week: number
	appointment_mode: string
	slots: AvailabilitySlot[]
	is_active?: boolean
}

export interface BulkAvailabilityPayload {
	hospital_id: string
	availability: Record<number, Record<string, unknown>>
}

export const createHospital = async (data: CreateHospitalPayload): Promise<CreateHospitalResponse> => {
	const res = await ApiService.post<CreateHospitalResponse>(API_ENDPOINTS.DOCTOR_PROFILE.HOSPITALS, data)
	return res.data
}

export const updateHospital = async (payload: UpdateHospitalPayload) => {
	return ApiService.patch(API_ENDPOINTS.DOCTOR_PROFILE.UPDATE_HOSPITAL, payload)
}

/** "Deactivate" on a hospital: the server removes the link (its hours stop producing slots) and, when it was the primary one, promotes another. */
export const deleteHospital = async (hospitalId: string): Promise<{ message?: string }> => {
	const res = await ApiService.delete<{ message?: string }>(API_ENDPOINTS.DOCTOR_PROFILE.DELETE_HOSPITAL(hospitalId))
	return res.data
}

export const updateAvailability = async (payload: UpdateAvailabilityPayload) => {
	return ApiService.patch(API_ENDPOINTS.DOCTOR_PROFILE.UPDATE_AVAILABILITY, payload)
}

export const updateWeeklyAvailability = async (payload: BulkAvailabilityPayload) => {
	return ApiService.patch(API_ENDPOINTS.DOCTOR_PROFILE.UPDATE_AVAILABILITY, payload)
}

/**
 * The doctor's hospitals with the weekly working hours of each: GET /api/doctors/hospitals, the list both apps'
 * Availability screens read. The hours of the OTHER hospitals are what a block is checked against for a clash.
 */
export const getDoctorHospitalHours = async (): Promise<DoctorHospitalHours[]> => {
	const res = await ApiService.get<{
		data: { hospital?: { id: string; name: string }; availability?: WeeklyAvailability }[]
	}>(API_ENDPOINTS.DOCTOR_PROFILE.HOSPITALS)
	return (res.data.data ?? [])
		.filter((h) => h.hospital?.id)
		.map((h) => ({ hospitalId: h.hospital!.id, name: h.hospital!.name, availability: h.availability ?? {} }))
}

// ----pre-intake --------------------------------------------------------------

export interface PreIntakePayload {
	symptoms?: string
	duration?: string
	severity?: 'mild' | 'moderate' | 'severe'
}

export const updatePreIntake = async (appointmentId: string, payload: PreIntakePayload) => {
	const res = await ApiService.patch(API_ENDPOINTS.APPOINTMENTS.PRE_INTAKE(appointmentId), payload)

	return res.data
}

// -- Doctor achievements --------------------------------------------------------

export interface AchievementsResponse {
	success: boolean
	message: string
	data: DoctorAchievementItem[]
}

export interface AchievementResponse {
	success: boolean
	message: string
	data: DoctorAchievementItem
}

export interface AchievementPayload {
	title: string
	achievement_type: DoctorAchievementType
	organization?: string | null
	achievement_date?: string | null // YYYY-MM-DD
	description?: string | null
	is_public?: boolean
}

/**
 * An achievement's body: plain JSON without a document, or one multipart request (`payload` + `document`) with
 * one. The app never sends a storage key: the server stores the file and links it.
 */
const achievementBody = (payload: Partial<AchievementPayload>, document?: File | null): unknown => {
	if (!document) return payload
	const form = new FormData()
	form.append('payload', JSON.stringify(payload))
	form.append('document', document, document.name)
	return form
}

export const getAchievements = async (): Promise<AchievementsResponse> => {
	const res = await ApiService.get<AchievementsResponse>(API_ENDPOINTS.DOCTOR_PROFILE.ACHIEVEMENTS)
	return res.data
}

export const createAchievement = async (
	payload: AchievementPayload,
	document?: File | null
): Promise<AchievementResponse> => {
	const res = await ApiService.post<AchievementResponse>(
		API_ENDPOINTS.DOCTOR_PROFILE.ACHIEVEMENTS,
		achievementBody(payload, document)
	)
	return res.data
}

export const updateAchievement = async (
	publicId: string,
	payload: Partial<AchievementPayload>,
	document?: File | null
): Promise<AchievementResponse> => {
	const res = await ApiService.put<AchievementResponse>(
		API_ENDPOINTS.DOCTOR_PROFILE.ACHIEVEMENT_BY_ID(publicId),
		achievementBody(payload, document)
	)
	return res.data
}

export const deleteAchievement = async (publicId: string) => {
	const res = await ApiService.delete(API_ENDPOINTS.DOCTOR_PROFILE.ACHIEVEMENT_BY_ID(publicId))
	return res.data
}
