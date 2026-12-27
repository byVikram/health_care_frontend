// Home-care categories and services in the admin console (/api/admin/ancillary).
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import ApiService from '../../../services/apiService'
import type { CategoryDetail, CategorySummary, Service, ServiceInput, SubCategory } from './types'

interface Envelope<T> {
	success: boolean
	data: T
	message: string
}

export const listCategories = async () => {
	const res = await ApiService.get<Envelope<CategorySummary[]>>(API_ENDPOINTS.ADMIN.ANCILLARY_SPECIALTIES)
	return res.data.data
}

export const getCategory = async (id: string) => {
	const res = await ApiService.get<Envelope<CategoryDetail>>(API_ENDPOINTS.ADMIN.ANCILLARY_SPECIALTY(id))
	return res.data.data
}

export const saveCategory = async (input: { label: string; description: string }, id?: string) => {
	const res = id
		? await ApiService.patch<Envelope<CategoryDetail>>(API_ENDPOINTS.ADMIN.ANCILLARY_SPECIALTY(id), input)
		: await ApiService.post<Envelope<CategoryDetail>>(API_ENDPOINTS.ADMIN.ANCILLARY_SPECIALTIES, input)
	return res.data.data
}

export const showCategory = async (id: string, visible: boolean) => {
	await ApiService.patch(API_ENDPOINTS.ADMIN.ANCILLARY_SPECIALTY(id), { is_active: visible })
}

export const saveSubCategory = async (
	specialtyId: string,
	input: { label: string; description: string },
	id?: string
) => {
	const res = id
		? await ApiService.patch<Envelope<SubCategory>>(API_ENDPOINTS.ADMIN.ANCILLARY_CATEGORY_DETAIL(id), input)
		: await ApiService.post<Envelope<SubCategory>>(API_ENDPOINTS.ADMIN.ANCILLARY_CATEGORIES, {
				...input,
				specialty_id: specialtyId,
			})
	return res.data.data
}

export const deleteSubCategory = async (id: string) => {
	await ApiService.delete(API_ENDPOINTS.ADMIN.ANCILLARY_CATEGORY_DETAIL(id))
}

export const createService = async ({ category_id, ...input }: ServiceInput) => {
	const res = await ApiService.post<Envelope<Service>>(
		API_ENDPOINTS.ADMIN.ANCILLARY_CATEGORY_PROCEDURES(category_id),
		input
	)
	return res.data.data
}

export const updateService = async (id: string, input: Partial<ServiceInput>) => {
	const res = await ApiService.patch<Envelope<Service>>(API_ENDPOINTS.ADMIN.ANCILLARY_PROCEDURE_DETAIL(id), input)
	return res.data.data
}

export const deleteService = async (id: string) => {
	await ApiService.delete(API_ENDPOINTS.ADMIN.ANCILLARY_PROCEDURE_DETAIL(id))
}
