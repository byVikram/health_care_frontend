export const USER_ROLES = {
	DOCTOR: 'doctor',
	PATIENT: 'patient',
	SUPER_ADMIN: 'super_admin',
	SUPPORT_ADMIN: 'support_admin',
	BILLING_ADMIN: 'billing_admin',
	COMPLIANCE_ADMIN: 'compliance_admin',
	OPS_ADMIN: 'ops_admin',
	CONTENT_ADMIN: 'content_admin',
	ADMIN: 'admin',
	ICU: 'icu_care_partner',
}

export const ADMIN_ROLES = [
	USER_ROLES.SUPER_ADMIN,
	USER_ROLES.SUPPORT_ADMIN,
	USER_ROLES.BILLING_ADMIN,
	USER_ROLES.COMPLIANCE_ADMIN,
	USER_ROLES.OPS_ADMIN,
	USER_ROLES.CONTENT_ADMIN,
	USER_ROLES.ADMIN,
]

/** What each admin role is called. `billing_admin` can no longer be invited (there are no payments); old accounts still show. */
export const ADMIN_ROLE_NAMES: Record<string, string> = {
	super_admin: 'Super admin',
	compliance_admin: 'Verification officer',
	ops_admin: 'Ops manager',
	content_admin: 'Content moderator',
	support_admin: 'Support',
	billing_admin: 'Billing (retired)',
}

export type InvitableAdminRole = 'compliance_admin' | 'ops_admin' | 'content_admin' | 'support_admin'

/** The roles a super admin can invite someone into (the server's list: CreateSubAdminRequest). */
export const INVITABLE_ADMIN_ROLES: { label: string; value: InvitableAdminRole }[] = (
	['compliance_admin', 'ops_admin', 'content_admin', 'support_admin'] as const
).map((value) => ({ value, label: ADMIN_ROLE_NAMES[value] }))

/** How many days ahead (today included) a patient can pick a doctor's slot: the same on the web and in the mobile app. */
export const BOOKING_WINDOW_DAYS = 14

/** Categories an admin can choose for an article. */
export const ARTICLE_CATEGORIES = [
	{ value: 'Cardiology', label: 'Cardiology' },
	{ value: 'Pediatrics', label: 'Pediatrics' },
	{ value: 'Endocrinology', label: 'Endocrinology' },
	{ value: 'Oncology', label: 'Oncology' },
	{ value: 'Neurology', label: 'Neurology' },
	{ value: 'General Health', label: 'General Health' },
	{ value: 'Preventive Care', label: 'Preventive Care' },
	{ value: 'Nutrition', label: 'Nutrition' },
	{ value: 'Mental Wellness', label: 'Mental Wellness' },
	{ value: 'Other', label: 'Other' },
]
