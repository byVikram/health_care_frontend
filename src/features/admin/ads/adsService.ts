// Advertisements in the admin console (/api/admin/ads).
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import ApiService from '../../../services/apiService'
import type { AdInput, AdList, AdOptions, AdRow, AdStats } from './types'

interface Envelope<T> {
	success: boolean
	data: T
	message: string
}

const get = async <T>(url: string, query: Record<string, unknown> = {}) => {
	const set = Object.fromEntries(Object.entries(query).filter(([, value]) => value !== undefined && value !== ''))
	const res = await ApiService.getWithParams<Envelope<T>>(url, set)
	return res.data.data
}

export const listAds = (query: Record<string, unknown>) => get<AdList>(API_ENDPOINTS.ADMIN.ADS, query)

export const getAdStats = () => get<AdStats>(API_ENDPOINTS.ADMIN.AD_STATS)

export const getAdOptions = () => get<AdOptions>(API_ENDPOINTS.ADMIN.AD_OPTIONS)

export const getAd = (id: string) => get<AdRow>(API_ENDPOINTS.ADMIN.AD_DETAIL(id))

export const saveAd = async (input: AdInput, id?: string) => {
	const res = id
		? await ApiService.put<Envelope<AdRow>>(API_ENDPOINTS.ADMIN.AD_DETAIL(id), input)
		: await ApiService.post<Envelope<AdRow>>(API_ENDPOINTS.ADMIN.ADS, input)
	return res.data
}

export const publishAd = async (id: string, publish: boolean) => {
	const res = await ApiService.patch<Envelope<AdRow>>(API_ENDPOINTS.ADMIN.AD_STATUS(id), { publish })
	return res.data
}

export const deleteAd = async (id: string) => {
	const res = await ApiService.delete<Envelope<null>>(API_ENDPOINTS.ADMIN.AD_DETAIL(id))
	return res.data
}
