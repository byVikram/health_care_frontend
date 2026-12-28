import type { AdTone } from '../../../components/common/AdBanner/adTones'
import type { AdPlacement } from '../../../services/adService'

export type AdStatus = 'published' | 'scheduled' | 'draft' | 'expired'

export interface AdRow {
	id: string
	title: string
	description: string | null
	cta_label: string | null
	tone: AdTone | null
	image_url: string | null
	/** null: an ad of the doctors' dashboard, not yet in a patient place. */
	placement: AdPlacement | null
	placement_label: string | null
	link: string
	start_date: string | null
	end_date: string | null
	status: AdStatus
	impressions: number
	clicks: number
	ctr: number
}

export interface AdList {
	items: AdRow[]
	total: number
	counts: Record<AdStatus | 'all', number>
}

export interface AdStats {
	live: number
	impressions: number
	clicks: number
	ctr: number
	ending_this_month: number
}

export interface AdOptions {
	placements: { key: AdPlacement; label: string; size: string; hint: string }[]
	links: { path: string; label: string }[]
}

export interface AdInput {
	title: string
	description: string
	cta_label: string
	tone: AdTone
	image_url: string
	placement: AdPlacement
	link: string
	start_date: string | null
	end_date: string | null
	publish: boolean
}
