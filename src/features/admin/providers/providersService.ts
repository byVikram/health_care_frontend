// src/features/admin/providers/providersService.ts
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import ApiService from '../../../services/apiService'
import type { BookingsQuery } from '../shared/people/BookingsTable'
import type { Envelope } from '../shared/people/peopleTypes'
import type { ProviderPerformanceData, ProviderRecord, ProvidersPageData, ProviderVisitsData } from './types'

export const getProviders = async (params: Record<string, unknown>) => {
	const res = await ApiService.getWithParams<Envelope<ProvidersPageData>>(API_ENDPOINTS.ADMIN.PROVIDERS, params)
	return res.data.data
}

export const getProviderRecord = async (id: string) => {
	const res = await ApiService.get<Envelope<ProviderRecord>>(API_ENDPOINTS.ADMIN.PROVIDER_RECORD(id))
	return res.data.data
}

export const getProviderVisits = async (id: string, { tab, q, when, page, page_size }: BookingsQuery) => {
	const res = await ApiService.getWithParams<Envelope<ProviderVisitsData>>(API_ENDPOINTS.ADMIN.PROVIDER_VISITS(id), {
		tab,
		q: q || undefined,
		when: when || undefined,
		page,
		page_size,
	})
	return res.data.data
}

export const getProviderPerformance = async (id: string) => {
	const res = await ApiService.get<Envelope<ProviderPerformanceData>>(API_ENDPOINTS.ADMIN.PROVIDER_PERFORMANCE(id))
	return res.data.data
}
