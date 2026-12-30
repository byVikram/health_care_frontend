export const ROUTES = {
	ROOT: '/',
	HOME_V2: '/home-v2',

	AUTH: {
		LOGIN: '/login',
		REGISTER: '/register',
	},

	PUBLIC: {
		WELCOME: '/welcome',
		WELCOME_DOCTOR: '/welcome-doctor',
		HEALTH_QUESTIONS: '/health-questions',
		HEALTH_QUESTION_DETAIL: '/health-questions/:id',
		ABOUT: '/about',
		CONTACT: '/contact',
		TERMS: '/terms',
		PRIVACY: '/privacy',
		DATA_SECURITY: '/data-security',
	},

	DOCTORS: {
		DETAIL: '/doctors/:id',
		SEARCH: '/doctors/search',
	},

	ANCILLARY: {
		SEARCH: '/ancillary/search',
	},

	ALLIED: {
		SEARCH: '/allied/search',
	},

	THERAPEUTIC: {
		SEARCH: '/therapeutic/search',
	},

	BLOGS: {
		LIST: '/blogs',
		DETAIL: '/blogs/:slug',
	},

	COMMUNITIES: {
		LIST: '/communities',
	},

	EVENTS: {
		LIST: '/events',
		DETAIL: '/events/:id',
	},

	SPECIALITIES: '/specialities',
	SYMPTOMS: '/symptoms',
	SPECIALITIES_V2: '/specialities-v2',
	SYMPTOMS_V2: '/symptoms-v2',

	ROLE_SELECT: '/role-select',
	ONBOARDING_ROLE: '/onboarding/:roleId',
	ONBOARDING_REGISTER: '/onboarding/register',

	DOCTOR_ACCOUNT_DETAILS: '/doctor/account-details',

	DOCTOR: {
		EVENTS: '/doctor/events',
		EVENT_CREATE: '/doctor/events/create',
		EVENT_EDIT: '/doctor/events/:id/edit',
	},

	PAYMENT: '/payment',
	APPOINTMENT_CONFIRMED: '/appointment-confirmed',

	APPOINTMENTS: '/portal/appointments',

	/** ICU care. `HOME` and `HOSPITAL` are the patient's pages; the others are the ICU care partner's own. */
	ICU: {
		HOME: '/icu-beds',
		HOSPITAL: '/icu-beds/:hospitalId',
		PARTNER_BEDS: '/icu',
		PARTNER_UPDATE: '/icu/availability',
		PARTNER_PROFILE: '/icu/profile',
	},
	/** The patient's My bookings page (doctor visits, home care, lab and pharmacy in one list). */
	BOOKINGS: '/bookings',
	/** The patient's medical records: prescriptions, lab reports and their own uploads, for them and their family. */
	MEDICAL_RECORDS: '/medical-records',
	/** The patient's lab tests: browse, cart and slot, review, booked, one order and its report. */
	LAB: {
		HOME: '/lab-tests',
		CART: '/lab-tests/cart',
		REVIEW: '/lab-tests/review',
		BOOKED: '/lab-tests/booked',
		ORDER: '/lab-tests/orders/:orderId',
		REPORT: '/lab-tests/orders/:orderId/report',
	},
	/** Nursing care at home (patients): browse -> who / where / when -> review -> finding a nurse (Book now) or booked (Later) -> order. */
	NURSING: {
		HOME: '/nursing-care',
		SCHEDULE: '/nursing-care/schedule',
		MATCHING: '/nursing-care/finding/:requestId',
		BOOKED: '/nursing-care/booked/:requestId',
		ORDER: '/nursing-care/orders/:requestId',
	},
	/** The other home-care services (physiotherapy, rehab-care, home-care, medical-equipment): the same pages as nursing, under /care/<service>. Build addresses with carePath(). */
	CARE: {
		HOME: '/care/:serviceKey',
		SCHEDULE: '/care/:serviceKey/schedule',
		MATCHING: '/care/:serviceKey/finding/:requestId',
		BOOKED: '/care/:serviceKey/booked/:requestId',
		ORDER: '/care/:serviceKey/orders/:requestId',
	},
	/** The doctor's Schedule page (calendar, clinics, the day's list and booking requests). */
	SCHEDULE: '/schedule',

	PORTAL: {
		HOME: '/portal',
		/** Doctor Dashboard V2 (the redesigned home); V1 stays at HOME. */
		HOME_V2: '/portal-v2',
		PROFILE: '/profile',
		FAVOURITES: '/portal/favourites',
		CONSULTATION: '/consultation/:patientId/:appointmentId',
		APPOINTMENT_DETAIL: '/portal/appointments/:appointmentId',
	},

	ADMIN: {
		LOGIN: '/admin/login',
		DASHBOARD: '/admin',
		VERIFICATIONS: '/admin/verifications',
		VERIFICATION_REVIEW: '/admin/verifications/:type/:id',
		DOCTORS: '/admin/doctors',
		DOCTOR: '/admin/doctors/:id',
		PROVIDERS: '/admin/providers',
		PROVIDER: '/admin/providers/:id',
		PATIENTS: '/admin/patients',
		PATIENT: '/admin/patients/:id',
		APPOINTMENTS: '/admin/appointments',
		CONTACT_MESSAGES: '/admin/contact-messages',
		AUDITS: '/admin/audits',
		SPECIALITIES: '/admin/specialities',
		BLOGS: '/admin/blogs',
		BLOG_CREATE: '/admin/blogs/create',
		BLOG_EDIT: '/admin/blogs/edit/:id',
		COMMENTS: '/admin/comments',
		REVIEWS: '/admin/reviews',
		ADS: '/admin/ads',
		AD_NEW: '/admin/ads/new',
		AD_EDIT: '/admin/ads/:id',
		COMMUNITIES: '/admin/communities',
		COMMUNITY_NEW: '/admin/communities/new',
		COMMUNITY_EDIT: '/admin/communities/:id',
		EVENTS: '/admin/events',
		QA: '/admin/qa',
		ARTICLES: '/admin/articles',
		ADMINS: '/admin/admins',
		PROFILE: '/admin/profile',
		LAB_ORDERS: '/admin/lab-orders',
		LAB_ORDER: '/admin/lab-orders/:id',
		PHARMACY_ORDERS: '/admin/pharmacy-orders',
		PHARMACY_ORDER: '/admin/pharmacy-orders/:id',
		ANCILLARY: '/admin/ancillary',
		ANCILLARY_DETAIL: '/admin/ancillary/:id',
		ANCILLARY_CATEGORIES: '/admin/ancillary-categories',
	},
}
