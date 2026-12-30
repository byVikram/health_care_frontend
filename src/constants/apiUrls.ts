// src/constants/apiUrls.ts
export const API_ENDPOINTS = {
	CONTACT_INQUIRIES: {
		/** POST (public): a message from the Contact us page. */
		CREATE: '/api/contact-inquiries',
	},
	AUTH: {
		SEND_OTP: '/api/auth/send-otp',
		VERIFY_OTP: '/api/auth/verify-otp',
		REFRESH: '/api/auth/refresh',
		LOGOUT: '/api/auth/logout',
		GET_ROLES: '/api/auth/get-roles',
		CREATE_USER: '/api/auth/create-user',
		SESSIONS: '/api/auth/sessions',
		SESSION_LOGOUT: (id: string) => `/api/auth/sessions/${id}`,
		/** DELETE: logs out every session but the calling one; answers how many (`revoked`). */
		SESSIONS_OTHERS: '/api/auth/sessions/others',
		/** POST: marks a new login as recognised ("Yes, it was me"). */
		SESSION_ACKNOWLEDGE: (id: string) => `/api/auth/sessions/${id}/acknowledge`,
		/** DELETE: soft-deletes the signed-in account (any role) and logs out every session. */
		DELETE_ACCOUNT: '/api/auth/me',
	},
	DOCTORS: {
		SEARCH: '/api/doctors',
		DETAIL: (id: string) => `/api/doctors/${id}`,
		AVAILABILITY: '/api/doctors/availability',
		OVERRIDES: '/api/doctors/availability/overrides',
		OVERRIDES_PREVIEW: '/api/doctors/availability/overrides/preview',
		/** GET: the signed-in doctor's clinics (primary first) with today's workload. */
		CLINICS: '/api/doctors/clinics',
	},
	/** ICU care: the partner's own hospital, and the hospitals patients see. */
	ICU: {
		ME: '/api/icu/me',
		MY_HOSPITAL: '/api/icu/me/hospital',
		MY_AVAILABILITY: '/api/icu/me/availability',
		MY_DOCUMENTS: '/api/icu/me/documents',
		MY_REGISTRATION: '/api/icu/me/registration',
		MY_REMINDERS: '/api/icu/me/reminders',
		HOSPITALS: '/api/icu/hospitals',
		HOSPITAL: (id: string) => `/api/icu/hospitals/${id}`,
	},
	UPLOADS: {
		/** PUT (multipart `file`): the signed-in user's own profile photo, for every role. */
		AVATAR: '/api/uploads/avatar',
	},
	DOCTOR_PROFILE: {
		STATUS: '/api/doctors/me/status',
		DETAILS: '/api/doctors/details',
		PERSONAL_DETAILS: '/api/doctors/personal-details',
		PROFESSIONAL_DETAILS: '/api/doctors/professional-details',
		ADDITIONAL_DETAILS: '/api/doctors/profile/additional-details',
		HOSPITALS: '/api/doctors/hospitals',
		UPDATE_HOSPITAL: '/api/doctors/hospitals',
		/** DELETE: removes (soft delete) one of the doctor's hospitals; `id` is the hospital's public id. */
		DELETE_HOSPITAL: (id: string) => `/api/doctors/hospitals/${id}`,
		UPDATE_AVAILABILITY: '/api/doctors/availability',
		DELETE_ACCOUNT: '/api/doctors/profile',
		ACHIEVEMENTS: '/api/doctors/achievements',
		ACHIEVEMENT_BY_ID: (publicId: string) => `/api/doctors/achievements/${publicId}`,
	},
	SPECIALITIES: {
		LIST: '/api/specialities',
		SYMPTOMS: '/api/specialities/symptoms',
	},
	AREA_OF_EXPERTISE: {
		LIST: '/api/doctors/area-of-expertise',
	},
	TREATMENT_OFFERINGS: {
		LIST: '/api/doctors/treatments-offering',
	},
	USERS: {
		GET: '/api/users',
		CREATE: '/api/users',
		UPDATE: (id: string | number) => `/api/users/${id}`,
		DELETE: (id: string | number) => `/api/users/${id}`,
	},
	PATIENT: {
		ME: '/api/patients/me/details',
		UPDATE: '/api/patients/me/details',
		FAMILY_MEMBERS: '/api/patients/family-members',
		FAMILY_MEMBER_BY_ID: (id: string) => `/api/patients/family-members/${id}`,
		FAMILY_MEMBER_IDENTITY_DOCUMENT: (id: string) => `/api/patients/family-members/${id}/identity-document`,
		GET_BY_ID: (id: string) => `/api/patients/${id}/details`,
		/** "Needs your action" on My bookings: what a doctor prescribed that is not ordered yet (GET the list; GET one booking's, what a click puts in the cart). */
		PRESCRIPTION_ACTIONS: '/api/patients/me/prescription-actions',
		PRESCRIPTION_ACTION: (appointmentId: string) => `/api/patients/me/prescription-actions/${appointmentId}`,
		/** The medical records: GET a person's list (uploads and visit prescriptions), POST an upload (multipart). */
		RECORDS: '/api/patients/records',
		/** GET one record with a signed link to its file; DELETE one the patient uploaded. */
		RECORD_BY_ID: (id: string) => `/api/patients/records/${id}`,
		ADDRESSES: '/api/patients/me/addresses',
		ADDRESS_UPDATE: (id: string) => `/api/patients/me/addresses/${id}`,
		VITALS_CREATE: '/api/patients/vitals',
		VITALS_LATEST: (id: string) => `/api/patients/${id}/vitals/latest`,
		VITALS_HISTORY: (id: string) => `/api/patients/${id}/vitals`,
		VITAL_RANGES: '/api/patients/vitals/ranges',
		REPORTS: (id: string) => `/api/patients/${id}/reports`,
		REPORTS_CREATE: '/api/patients/reports',
		FAVOURITES: '/api/doctors/favourites',
		TOGGLE_FAVOURITE: (doctorPublicId: string) => `/api/doctors/favourites/${doctorPublicId}`,
		LABORATORY_REPORTS: (id: string) => `/api/patients/${id}/laboratory-reports`,
		APPOINTMENTS_HOSPITALS: '/api/patients/appointments/hospitals',
		/** GET: the signed-in patient's header data: name, display id (KH-...), photo, profile completion %, family count. */
		SUMMARY: '/api/patients/me/summary',
		/** GET ?category=all|doctor|ancillary|lab|pharmacy&page&limit: the combined bookings list (the app's Bookings tab). */
		BOOKINGS: '/api/patients/me/bookings',
	},
	/** Medicines (LabStack through our backend): the doctor's search while writing a prescription. Ordering is not built on the web yet. */
	PHARMACY: {
		DRUG_SEARCH: '/api/pharmacy/drugs/search',
	},
	/** Lab tests (LabStack through our backend): the catalogue, live availability / slots / quote and the patient's orders. */
	LABS: {
		CATALOGUE: '/api/laboratory/catalogue',
		TAGS: '/api/laboratory/catalogue/tags',
		ITEM: (kind: string, id: string) => `/api/laboratory/catalogue/${kind}/${id}`,
		AVAILABILITY: '/api/laboratory/availability',
		SLOTS: '/api/laboratory/slots',
		QUOTE: '/api/laboratory/quote',
		ORDERS: '/api/laboratory/orders',
	},
	/** Home care (nursing care at home): the catalogue, the instant / scheduled bookings and the patient's orders. All under /api/ancillary. */
	ANCILLARY: {
		CATALOG: '/api/ancillary/catalog',
		CATEGORIES: '/api/ancillary/categories',
		PACKAGE_DETAIL: (id: string) => `/api/ancillary/packages/${id}`,
		/** POST: an instant ("Book now") request. */
		REQUESTS: '/api/ancillary/patient/requests',
		/** POST: a scheduled ("Later") order of up to 7 visits. */
		REQUESTS_SCHEDULED: '/api/ancillary/requests/scheduled',
		ACTIVE_REQUEST: '/api/ancillary/patient/requests/active',
		REQUEST_STATUS: (id: string) => `/api/ancillary/patient/requests/${id}/status`,
		TIP: (id: string) => `/api/ancillary/patient/requests/${id}/tip`,
		SEARCH_AGAIN: (id: string) => `/api/ancillary/patient/requests/${id}/search-again`,
		CANCEL: (id: string) => `/api/ancillary/patient/requests/${id}/cancel`,
		CANCEL_VISITS: (id: string) => `/api/ancillary/patient/requests/${id}/visits/cancel`,
		RESCHEDULE_VISIT: (id: string, visitId: string) =>
			`/api/ancillary/patient/requests/${id}/visits/${visitId}/reschedule`,
		BOOKING_RESTRICTION: '/api/ancillary/patient/booking-restriction',
		REVIEWS: '/api/ancillary/reviews',
		REVIEW_BY_BOOKING: (id: string) => `/api/ancillary/reviews/booking/${id}`,
		/** WebSocket (ws:// or wss://, built from the API base URL): the first message is {type:'auth', token}. */
		WS_PATIENT_REQUEST: (id: string) => `/api/ancillary/ws/patient/requests/${id}`,
	},
	REVIEWS: {
		CREATE: '/api/reviews',
		BY_DOCTOR: (doctorId: string | number) => `/api/reviews/doctor/${doctorId}`,
		BY_APPOINTMENT: (appointmentId: string | number) => `/api/reviews/appointment/${appointmentId}`,
	},
	LOOKUP: {
		GET: '/api/lookup',
		/** GET: the signed-in user's sidebar rows (stable keys, label, icon key, group), chosen by role; the same list the mobile app's drawer shows. */
		NAVIGATION: '/api/lookup/navigation',
		/** GET: public client config (home_care_visit_policy, nursing_helpline_number ...). */
		APP_CONFIG: '/api/lookup/app-config',
	},
	DOCTORS_FAVOURITES: {
		GET: '/api/doctors/favourites',
		TOGGLE: (publicId: string) => `/api/doctors/favourites/${publicId}`,
	},
	APPOINTMENTS: {
		GET: '/api/appointments',
		CREATE: '/api/appointments',
		UPDATE: '/api/appointments/update-status',
		GET_BY_ID: (id: string | number) => `/api/appointments/${id}`,
		CHECK_IN: (id: string) => `/api/appointments/${id}/check-in`,
		PRE_INTAKE: (id: string) => `/api/appointments/${id}/pre-intake`,
		RESCHEDULE: '/api/appointments/reschedule',
		ACTIVE_CONSENT: '/api/appointments/active/consent',
		/** GET: is online booking paused for the signed-in patient (repeated missed appointments), and until when. */
		BOOKING_RESTRICTION: '/api/appointments/me/booking-restriction',
		/** GET ?doctor_id&appointment_date&hospital_id&patient_id: would this booking be a free follow-up (the booking decides again). */
		FREE_FOLLOWUP: '/api/appointments/me/free-followup',
		STATUSES: '/api/appointments/statuses',
		/** Doctor only: the "Auto-confirm bookings" switch (GET reads it, PUT {enabled} sets it). */
		AUTO_CONFIRM: '/api/appointments/me/auto-confirm',
	},
	TREATMENTS: {
		GET_BY_APPOINTMENT: (appointmentId: string) => `/api/treatments/appointment/${appointmentId}`,
		PATIENT_HISTORY: (patientPublicId: string) => `/api/treatments/patient/${patientPublicId}/history`,
		/** POST: creates the visit's treatment record (the follow-up date can be saved with it). PATCH on GET_BY_APPOINTMENT updates it. */
		CREATE: '/api/treatments',
		/** POST (multipart): the doctor's consultation notes (typed text and/or a scribbled image). Final once submitted (409 on any later edit). */
		SUBMIT_NOTES: (appointmentId: string) => `/api/treatments/appointment/${appointmentId}/notes`,
		/** GET: a fresh signed link (about 5 minutes) to the prescription image the server drew from the submitted notes; 404 until submitted. */
		PRESCRIPTION: (appointmentId: string) => `/api/treatments/appointment/${appointmentId}/prescription`,
	},
	CHATBOT: {
		SESSIONS: '/api/chatbot/sessions',
		SESSION_DETAIL: (id: string) => `/api/chatbot/sessions/${id}`,
		SEND_MESSAGE: (id: string) => `/api/chatbot/sessions/${id}/message`,
		LOG_FEEDBACK: (id: string) => `/api/chatbot/messages/${id}/feedback`,
	},
	REFERRALS: {
		CREATE: '/api/referrals',
		PENDING: '/api/referrals/pending',
		SENT: '/api/referrals/sent',
		RECEIVED: '/api/referrals/received',
		DETAIL: (id: string) => `/api/referrals/${id}`,
	},
	NOTIFICATIONS: {
		LIST: '/api/notifications',
		MARK_READ: (id: string) => `/api/notifications/${id}/read`,
	},
	ADMIN: {
		/** GET / PATCH: the signed-in admin's own account. */
		ME: '/api/admin/me',
		MY_ACTIVITY: '/api/admin/me/activity',
		DASHBOARD_OVERVIEW: '/api/admin/dashboard/overview',
		DASHBOARD_OFFICER: '/api/admin/dashboard/officer',
		DASHBOARD_INSIGHTS: '/api/admin/dashboard/insights',
		VERIFICATION_QUEUE: '/api/admin/verifications/queue',
		VERIFICATION_SUMMARY: '/api/admin/verifications/summary',
		VERIFICATION_APPLICATION: (targetType: string, targetId: string) =>
			`/api/admin/verifications/applications/${targetType}/${targetId}`,
		VERIFICATION_CLAIM: '/api/admin/verifications/claim',
		VERIFICATION_UNASSIGN: '/api/admin/verifications/unassign',
		VERIFICATION_REGISTER_MATCH: '/api/admin/verifications/register-match',
		VERIFICATION_OFFICERS: '/api/admin/verifications/officers',
		VERIFY_DOCTOR: (doctorId: string) => `/api/admin/doctors/${doctorId}/verify`,
		VERIFY_PROVIDER: (providerType: string, providerId: string) =>
			`/api/admin/providers/${providerType}/${providerId}/verify`,
		RECORD_DOCUMENT_REVIEW: '/api/admin/verifications/document-review',
		/** Doctors, home-care providers and patients: the lists and each person's record. */
		DOCTORS: '/api/admin/doctors',
		DOCTOR_RECORD: (doctorId: string) => `/api/admin/doctors/${doctorId}/record`,
		DOCTOR_APPOINTMENTS: (doctorId: string) => `/api/admin/doctors/${doctorId}/appointments`,
		DOCTOR_PERFORMANCE: (doctorId: string) => `/api/admin/doctors/${doctorId}/performance`,
		DOCTOR_REVIEWS: (doctorId: string) => `/api/admin/doctors/${doctorId}/reviews`,
		PROVIDERS: '/api/admin/providers',
		PROVIDER_RECORD: (providerId: string) => `/api/admin/providers/${providerId}/record`,
		PROVIDER_VISITS: (providerId: string) => `/api/admin/providers/${providerId}/visits`,
		PROVIDER_PERFORMANCE: (providerId: string) => `/api/admin/providers/${providerId}/performance`,
		PATIENTS: '/api/admin/patients',
		PATIENT_RECORD: (patientId: string) => `/api/admin/patients/${patientId}/record`,
		PATIENT_BOOKINGS: (patientId: string) => `/api/admin/patients/${patientId}/bookings`,
		PATIENT_ACTIVITY: (patientId: string) => `/api/admin/patients/${patientId}/activity`,
		/** POST {suspended, reason, cancel_appointments}. */
		ACCOUNT_SUSPENSION: (userPublicId: string) => `/api/admin/users/${userPublicId}/suspension`,
		SUPPORT_NOTES: (userPublicId: string) => `/api/admin/support/users/${userPublicId}/notes`,
		RESET_USER_OTP: (userPublicId: string) => `/api/admin/users/${userPublicId}/reset-otp`,
		APPOINTMENTS: '/api/admin/appointments',
		CONTACT_MESSAGES: '/api/admin/contact-inquiries',
		CONTACT_MESSAGE_STATS: '/api/admin/contact-inquiries/stats',
		CONTACT_MESSAGE: (messageId: string) => `/api/admin/contact-inquiries/${messageId}`,
		APPOINTMENT_STATS: '/api/admin/appointments/stats',
		APPOINTMENT: (appointmentId: string) => `/api/admin/appointments/${appointmentId}`,
		ORDERS: (kind: 'lab' | 'pharmacy') => `/api/admin/orders/${kind}`,
		ORDER_STATS: (kind: 'lab' | 'pharmacy') => `/api/admin/orders/${kind}/stats`,
		ORDER: (kind: 'lab' | 'pharmacy', orderId: string) => `/api/admin/orders/${kind}/${orderId}`,
		CANCEL_ORDER: (kind: 'lab' | 'pharmacy', orderId: string) => `/api/admin/orders/${kind}/${orderId}/cancel`,
		REFRESH_ORDER: (kind: 'lab' | 'pharmacy', orderId: string) => `/api/admin/orders/${kind}/${orderId}/refresh`,
		CARE_VISITS: '/api/admin/care-visits',
		CARE_VISIT_STATS: '/api/admin/care-visits/stats',
		CARE_VISIT_ESCALATIONS: '/api/admin/care-visits/escalations',
		CARE_VISIT: (visitId: string) => `/api/admin/care-visits/${visitId}`,
		RESCHEDULE_CARE_VISIT: (visitId: string) => `/api/admin/care-visits/${visitId}/reschedule`,
		CANCEL_APPOINTMENT: (appointmentPublicId: string) => `/api/admin/appointments/${appointmentPublicId}/cancel`,
		RESCHEDULE_APPOINTMENT: (appointmentPublicId: string) =>
			`/api/admin/appointments/${appointmentPublicId}/reschedule`,
		OPERATIONAL_LOGS: '/api/admin/audits/operational-logs',
		AUDIT_ACTIONS: '/api/admin/audits/actions',
		CHATBOT_SESSION_LOGS: '/api/admin/chatbot/session-logs',
		CLEAR_CHATBOT_MEMORY: (sessionId: string) => `/api/admin/chatbot/sessions/${sessionId}/memory`,
		REVIEWS: '/api/admin/reviews',
		REVIEW_STATS: '/api/admin/reviews/stats',
		REVIEW_STATUS: (kind: 'doctor' | 'home_care', id: string) => `/api/admin/reviews/${kind}/${id}/status`,
		SPECIALITIES: '/api/admin/specialities',
		PENDING_COMMENTS: '/api/admin/comments/pending',
		MODERATE_COMMENT: (commentId: string) => `/api/admin/comments/${commentId}/moderate`,
		/** POST (multipart `kind` + `file`): a picture for a blog, an ad or an event, stored in the public bucket. */
		CONTENT_IMAGES: '/api/admin/content-images',
		BLOGS: '/api/admin/blogs',
		BLOG_DETAIL: (blogId: string) => `/api/admin/blogs/${blogId}`,
		BLOG_STATUS: (blogId: string) => `/api/admin/blogs/${blogId}/status`,
		BLOG_STATS: '/api/admin/blogs/stats',
		BLOG_OPTIONS: '/api/admin/blogs/options',
		BLOG_DOCTORS: '/api/admin/blogs/doctors',
		ADS: '/api/admin/ads',
		AD_STATS: '/api/admin/ads/stats',
		AD_OPTIONS: '/api/admin/ads/options',
		AD_DETAIL: (adId: string) => `/api/admin/ads/${adId}`,
		AD_STATUS: (adId: string) => `/api/admin/ads/${adId}/status`,
		COMMUNITIES: '/api/admin/communities',
		COMMUNITY_DETAIL: (id: string) => `/api/admin/communities/${id}`,
		COMMUNITY_VISIBILITY: (id: string) => `/api/admin/communities/${id}/visibility`,
		EVENTS: '/api/admin/events',
		EVENT_DETAIL: (id: string) => `/api/admin/events/${id}`,
		QA_QUESTIONS: '/api/admin/qa/questions',
		QA_STATS: '/api/admin/qa/stats',
		QA_QUESTION_DETAIL: (id: string) => `/api/admin/qa/questions/${id}`,
		QA_QUESTION_STATUS: (id: string) => `/api/admin/qa/questions/${id}/status`,
		QA_ANSWER_STATUS: (id: string) => `/api/admin/qa/answers/${id}/status`,
		QA_REPLY_STATUS: (id: string) => `/api/admin/qa/replies/${id}/status`,
		SUB_ADMINS: '/api/admin/sub-admins',
		SUB_ADMIN: (publicId: string) => `/api/admin/sub-admins/${publicId}`,
		SUB_ADMIN_INVITE: (publicId: string) => `/api/admin/sub-admins/${publicId}/invite`,
		SUB_ADMIN_STATUS: (publicId: string) => `/api/admin/sub-admins/${publicId}/status`,
		ASSIGN_DOCTORS: '/api/admin/doctors/assign',
		CANCEL_ANCILLARY_REQUEST: (requestId: string) => `/api/admin/ancillary/requests/${requestId}/cancel`,
		ANCILLARY_SPECIALTIES: '/api/admin/ancillary/specialties',
		ANCILLARY_SPECIALTY: (specialtyId: string) => `/api/admin/ancillary/specialties/${specialtyId}`,
		ANCILLARY_CATEGORIES: '/api/admin/ancillary/categories',
		ANCILLARY_CATEGORY_DETAIL: (categoryId: string) => `/api/admin/ancillary/categories/${categoryId}`,
		ANCILLARY_CATEGORY_PROCEDURES: (categoryId: string) =>
			`/api/admin/ancillary/categories/${categoryId}/procedures`,
		ANCILLARY_PROCEDURE_DETAIL: (procedureId: string) => `/api/admin/ancillary/procedures/${procedureId}`,
	},
	EVENTS: {
		PUBLIC: '/api/events/public',
		PUBLIC_DETAIL: (id: string) => `/api/events/public/${id}`,
		LIST: '/api/events',
		CREATE: '/api/events',
		DETAIL: (id: string) => `/api/events/${id}`,
		UPDATE: (id: string) => `/api/events/${id}`,
		DELETE: (id: string) => `/api/events/${id}`,
	},
	BLOGS: {
		/** GET ?content_type: categories with at least one published post of that type. */
		CATEGORIES: '/api/blogs/categories',
	},
	COMMUNITIES: {
		LIST: '/api/communities',
	},
	QA: {
		LIST: '/api/qa',
		TAGS: '/api/qa/tags',
	},
	FOLLOW_UPS: {
		CREATE: '/api/follow-ups',
		CANCEL: (id: string) => `/api/follow-ups/${id}/cancel`,
	},
}
