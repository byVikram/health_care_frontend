// src/features/consultation/usePrescriptionLook.ts
//
// The configurable look of the prescription card (two colours, the footer text, the validity) as the backend's settings have it
// (GET /api/lookup/app-config -> `prescription`), so the doctor's preview looks like the saved page. Until the config has answered
// (or when it cannot) the defaults in config/prescription.ts are used: the card never waits for it. Read once per page load.

import { useEffect, useState } from 'react'
import ApiService from '../../services/apiService'
import { API_ENDPOINTS } from '../../constants/apiUrls'
import { DEFAULT_PRESCRIPTION_LOOK, prescriptionLookFrom, type PrescriptionLook } from '../../config/prescription'

type ConfigAnswer = { data?: { prescription?: Parameters<typeof prescriptionLookFrom>[0] } }

let cached: PrescriptionLook | null = null

export function usePrescriptionLook(): PrescriptionLook {
	const [look, setLook] = useState<PrescriptionLook>(cached ?? DEFAULT_PRESCRIPTION_LOOK)

	useEffect(() => {
		if (cached) return
		let cancelled = false
		const load = async () => {
			try {
				const res = await ApiService.get<ConfigAnswer>(API_ENDPOINTS.LOOKUP.APP_CONFIG, {
					suppressErrorToast: true,
				})
				cached = prescriptionLookFrom(res.data?.data?.prescription)
				if (!cancelled) setLook(cached)
			} catch {
				// Keep the defaults: the preview still draws.
			}
		}
		void load()
		return () => {
			cancelled = true
		}
	}, [])

	return look
}
