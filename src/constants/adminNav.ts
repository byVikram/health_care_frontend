// src/constants/adminNav.ts
//
// The admin console's sidebar, and which role may open each part. The areas mirror the server's (backend
// app/core/admin_roles.py): the server is what refuses a request, this only stops the console offering what would be refused.
import { USER_ROLES } from './constants'
import { ROUTES } from './routes'

const { SUPER_ADMIN, COMPLIANCE_ADMIN, SUPPORT_ADMIN, OPS_ADMIN, CONTENT_ADMIN } = USER_ROLES

export const ADMIN_AREAS = {
	verification: [SUPER_ADMIN, COMPLIANCE_ADMIN],
	people: [SUPER_ADMIN, SUPPORT_ADMIN, OPS_ADMIN],
	ancillary: [SUPER_ADMIN, SUPPORT_ADMIN, OPS_ADMIN],
	orders: [SUPER_ADMIN, SUPPORT_ADMIN, OPS_ADMIN],
	moderation: [SUPER_ADMIN, CONTENT_ADMIN],
	catalogue: [SUPER_ADMIN, OPS_ADMIN],
	admins: [SUPER_ADMIN],
	// the dashboard's money, growth and team figures
	insights: [SUPER_ADMIN],
	audit: [SUPER_ADMIN],
	// messages sent from the public Contact us page
	contact: [SUPER_ADMIN],
}

export type AdminArea = keyof typeof ADMIN_AREAS

/** Stroke icon paths (24x24), drawn by DeskIcon: the ones the console design uses. */
export const ADMIN_ICONS = {
	dashboard: 'M4 13h6V4H4zM14 20h6v-9h-6zM14 4v5h6V4zM4 20h6v-4H4z',
	verification: 'M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-4.5',
	appointments: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
	ancillary: 'M3 12h4l2-4 4 8 2-4h6',
	icu: 'M5 21V9l7-6 7 6v12M3 21h18M12 8v5M9.5 10.5h5',
	labOrders: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 1.8 3h10.4a2 2 0 0 0 1.8-3l-5-9V3M7.5 15h9',
	pharmacyOrders: 'M10.5 20.5a4.95 4.95 0 0 1-7-7l6-6a4.95 4.95 0 0 1 7 7zM8.5 8.5l7 7',
	doctors: 'M6 3v6a4 4 0 0 0 8 0V3M10 13v2a5 5 0 0 0 10 0v-2M20 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
	providers:
		'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a7 7 0 0 1 14 0v1M16 3.5a4 4 0 0 1 0 7M22 21v-1a7 7 0 0 0-4-6.3',
	patients: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21v-1a7 7 0 0 1 14 0v1',
	reviews: 'M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z',
	comments: 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5',
	ask: 'M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12z',
	communities:
		'M17 20v-2a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v2M10 10a4 4 0 1 0 0-8 4 4 0 0 0 0 8M21 20v-2a4 4 0 0 0-3-3.9M16 2.1a4 4 0 0 1 0 7.8',
	blog: 'M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8zM14 3v5h5',
	ads: 'M4 5h16v14H4zM4 15l4-4 4 4 3-3 5 5M15 9.5a1.5 1.5 0 1 0 0-.01',
	events: 'M5 21V4h11l-1 4 1 4H5',
	specialities: 'M6 3v6a4 4 0 0 0 8 0V3M10 13v2a5 5 0 0 0 10 0v-2M20 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
	categories: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
	admins: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM5 21v-1a7 7 0 0 1 14 0v1',
	audit: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
	contact: 'M4 6h16v12H4zM4 7l8 6 8-6',
	menu: 'M4 7h16M4 12h16M4 17h16',
	brand: 'M12 5v14M5 12h14',
}

export interface AdminNavItem {
	label: string
	path: string
	icon: string
	/** Left out: every admin. */
	area?: AdminArea
}

export interface AdminNavSection {
	label: string
	items: AdminNavItem[]
}

export const ADMIN_NAV: AdminNavSection[] = [
	{
		label: 'Operations',
		items: [
			{ label: 'Dashboard', path: ROUTES.ADMIN.DASHBOARD, icon: ADMIN_ICONS.dashboard },
			{
				label: 'Verification queue',
				path: ROUTES.ADMIN.VERIFICATIONS,
				icon: ADMIN_ICONS.verification,
				area: 'verification',
			},
			// the same queue, opened on its ICU tab
			{
				label: 'ICU verification',
				path: `${ROUTES.ADMIN.VERIFICATIONS}?tab=icu`,
				icon: ADMIN_ICONS.icu,
				area: 'verification',
			},
			{ label: 'Appointments', path: ROUTES.ADMIN.APPOINTMENTS, icon: ADMIN_ICONS.appointments, area: 'people' },
			{ label: 'Ancillary visits', path: ROUTES.ADMIN.ANCILLARY, icon: ADMIN_ICONS.ancillary, area: 'ancillary' },
			{ label: 'Lab orders', path: ROUTES.ADMIN.LAB_ORDERS, icon: ADMIN_ICONS.labOrders, area: 'orders' },
			{
				label: 'Pharmacy orders',
				path: ROUTES.ADMIN.PHARMACY_ORDERS,
				icon: ADMIN_ICONS.pharmacyOrders,
				area: 'orders',
			},
			{ label: 'Contact messages', path: ROUTES.ADMIN.CONTACT_MESSAGES, icon: ADMIN_ICONS.contact, area: 'contact' },
		],
	},
	{
		label: 'People',
		items: [
			{ label: 'Doctors', path: ROUTES.ADMIN.DOCTORS, icon: ADMIN_ICONS.doctors, area: 'people' },
			{ label: 'Ancillary providers', path: ROUTES.ADMIN.PROVIDERS, icon: ADMIN_ICONS.providers, area: 'people' },
			{ label: 'Patients', path: ROUTES.ADMIN.PATIENTS, icon: ADMIN_ICONS.patients, area: 'people' },
		],
	},
	{
		label: 'Content',
		items: [
			{ label: 'Review management', path: ROUTES.ADMIN.REVIEWS, icon: ADMIN_ICONS.reviews, area: 'moderation' },
			{ label: 'Comments', path: ROUTES.ADMIN.COMMENTS, icon: ADMIN_ICONS.comments, area: 'moderation' },
			{ label: 'Ask a doctor', path: ROUTES.ADMIN.QA, icon: ADMIN_ICONS.ask, area: 'moderation' },
			{ label: 'Communities', path: ROUTES.ADMIN.COMMUNITIES, icon: ADMIN_ICONS.communities, area: 'moderation' },
			{ label: 'Blog & articles', path: ROUTES.ADMIN.BLOGS, icon: ADMIN_ICONS.blog, area: 'moderation' },
			{ label: 'Advertisements', path: ROUTES.ADMIN.ADS, icon: ADMIN_ICONS.ads, area: 'moderation' },
			{ label: 'Events', path: ROUTES.ADMIN.EVENTS, icon: ADMIN_ICONS.events, area: 'moderation' },
		],
	},
	{
		label: 'Settings',
		items: [
			{
				label: 'Specialities',
				path: ROUTES.ADMIN.SPECIALITIES,
				icon: ADMIN_ICONS.specialities,
				area: 'catalogue',
			},
			{
				label: 'Ancillary categories',
				path: ROUTES.ADMIN.ANCILLARY_CATEGORIES,
				icon: ADMIN_ICONS.categories,
				area: 'catalogue',
			},
			{ label: 'Admin management', path: ROUTES.ADMIN.ADMINS, icon: ADMIN_ICONS.admins, area: 'admins' },
			{ label: 'Admin activity log', path: ROUTES.ADMIN.AUDITS, icon: ADMIN_ICONS.audit, area: 'audit' },
		],
	},
]

export const canOpen = (item: AdminNavItem, role: string | null) =>
	!item.area || (!!role && ADMIN_AREAS[item.area].includes(role))

/** The sidebar item a page belongs to (the item's own route, or one under it). */
export const navItemFor = (pathname: string, search = '') => {
	const items = ADMIN_NAV.flatMap((section) => section.items)
	// the queue's ICU tab, and an ICU application opened from it, belong to "ICU verification"
	const icu =
		pathname.startsWith(`${ROUTES.ADMIN.VERIFICATIONS}/icu/`) ||
		(pathname === ROUTES.ADMIN.VERIFICATIONS && new URLSearchParams(search).get('tab') === 'icu')
	if (icu) return items.find((item) => item.path === `${ROUTES.ADMIN.VERIFICATIONS}?tab=icu`)
	return items.find((item) =>
		item.path === ROUTES.ADMIN.DASHBOARD
			? pathname === item.path
			: pathname === item.path || pathname.startsWith(item.path + '/')
	)
}
