// src/features/admin/dashboard/officer/reviewPath.ts
import { generatePath } from 'react-router-dom'
import { ROUTES } from '../../../../constants/routes'

/** The page of one application. */
export const reviewPath = (application: { type: string; id: string }) =>
	generatePath(ROUTES.ADMIN.VERIFICATION_REVIEW, { type: application.type, id: application.id })
