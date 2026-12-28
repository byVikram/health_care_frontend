// src/features/admin/orders/ordersService.ts
//
// Lab and medicine orders in the admin console.
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import ApiService from '../../../services/apiService'
import type { Envelope } from '../shared/people/peopleTypes'
import type { OrderDetail, OrderKind, OrderListParams, OrderPage, OrderStats } from './types'

export const listOrders = async (kind: OrderKind, params: OrderListParams = {}) => {
	const set = Object.fromEntries(Object.entries(params).filter(([, value]) => value !== undefined && value !== ''))
	const res = await ApiService.getWithParams<Envelope<OrderPage>>(API_ENDPOINTS.ADMIN.ORDERS(kind), set)
	return res.data.data
}

export const getOrderStats = async (
	kind: OrderKind,
	params: Pick<OrderListParams, 'date_from' | 'date_to' | 'date_by'>
) => {
	const set = Object.fromEntries(Object.entries(params).filter(([, value]) => value))
	const res = await ApiService.getWithParams<Envelope<OrderStats>>(API_ENDPOINTS.ADMIN.ORDER_STATS(kind), set)
	return res.data.data
}

export const getOrder = async (kind: OrderKind, orderId: string) => {
	const res = await ApiService.get<Envelope<OrderDetail>>(API_ENDPOINTS.ADMIN.ORDER(kind, orderId))
	return res.data.data
}

export const cancelOrder = async (kind: OrderKind, orderId: string, reason: string) => {
	const res = await ApiService.post<Envelope<{ status: string }>>(API_ENDPOINTS.ADMIN.CANCEL_ORDER(kind, orderId), {
		reason,
	})
	return res.data
}

export const refreshOrder = async (kind: OrderKind, orderId: string) => {
	const res = await ApiService.post<Envelope<{ status: string; changed: boolean }>>(
		API_ENDPOINTS.ADMIN.REFRESH_ORDER(kind, orderId),
		{}
	)
	return res.data
}
