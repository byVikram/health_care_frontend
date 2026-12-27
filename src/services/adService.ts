// src/services/adService.ts
import type { AdTone } from '../components/common/AdBanner/adTones'
import ApiService from './apiService'

/** The four places a patient sees ads. */
export type AdPlacement = 'home' | 'doctors' | 'labs' | 'reads' | 'reads_side'

export interface Ad {
	public_id: string
	tag: string | null
	title: string
	subtitle: string | null
	cta_label: string | null
	tone: AdTone | null
	image_url: string | null
	/** A path on this site or an https link. */
	link: string | null
}

export const getAds = async (placement: AdPlacement): Promise<Ad[]> => {
	const res = await ApiService.getWithParams<{ success: boolean; data: Ad[] }>('/api/ads/active', { placement })
	return res.data.data ?? []
}

export interface Advertisement {
	id: string
	title: string
	image_url: string
	target_url: string
	is_active: boolean
	start_date?: string
	end_date?: string
	impressions: number
	clicks: number
	ctr?: number
}

export interface AdPlacementConfig {
	id: string
	page_route: string
	placement_key: string
	paragraph_index?: number
	category?: string
	ad: {
		id: string
		title: string
		image_url: string
		target_url: string
	}
}

export const getActiveAds = async (
	pageRoute: string,
	category?: string
): Promise<{ success: boolean; data: AdPlacementConfig[] }> => {
	const params: Record<string, string> = { page_route: pageRoute }
	if (category) {
		params.category = category
	}
	const res = await ApiService.getWithParams<{ success: boolean; data: AdPlacementConfig[] }>(
		'/api/ads/active',
		params
	)
	return res.data
}

export const trackAdMetric = async (
	adId: string,
	action: 'impression' | 'click'
): Promise<{ success: boolean; message: string }> => {
	const res = await ApiService.post<{ success: boolean; message: string }>(
		`/api/ads/${adId}/track?action=${action}`,
		{}
	)
	return res.data
}

const seen = new Set<string>()

/** Counts a view once per ad for as long as the page stays open. */
export const trackImpression = (adId: string): void => {
	if (seen.has(adId)) return
	seen.add(adId)
	trackAdMetric(adId, 'impression').catch(() => undefined)
}
