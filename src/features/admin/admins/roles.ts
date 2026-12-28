// What each admin role can open, in words. Read from the same table the sidebar uses (constants/adminNav.ts), so the
// console never describes a permission it does not give.
import { ADMIN_AREAS, type AdminArea } from '../../../constants/adminNav'

export const AREA_NAMES: Record<AdminArea, string> = {
	verification: 'Verify providers',
	people: 'Patients & bookings',
	ancillary: 'Ancillary visits',
	orders: 'Lab & pharmacy',
	moderation: 'Content & reviews',
	catalogue: 'Categories & prices',
	admins: 'Admins',
	insights: 'Money & team figures',
	audit: 'Activity log',
}

export const AREAS = Object.keys(AREA_NAMES) as AdminArea[]

export const TABLE_ROLES = ['super_admin', 'compliance_admin', 'ops_admin', 'content_admin', 'support_admin']

export const canUse = (role: string, area: AdminArea) => (ADMIN_AREAS[area] as string[]).includes(role)

/** "Can open: dashboard, verify providers." */
export const roleSummary = (role: string) =>
	`Can open: ${['dashboard', ...AREAS.filter((area) => canUse(role, area)).map((area) => AREA_NAMES[area].toLowerCase())].join(', ')}.`
