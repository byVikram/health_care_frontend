// src/features/admin/shared/useAdminList.ts
//
// The state of a server-paged admin list. Search, filters, page and page size live in the address bar, so a filtered list can
// be bookmarked and survives opening a record and coming back.
import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'

export interface AdminListQuery {
	page: number
	pageSize: number
	/** The search text ('' when none). */
	q: string
	/** The other filters that are set. */
	filters: Record<string, string>
}

export interface AdminListPage<T> {
	items: T[]
	total: number
}

const PAGE_KEYS = ['page', 'size', 'q']
const TYPING_DELAY_MS = 300

export function useAdminList<T>(fetchPage: (query: AdminListQuery) => Promise<AdminListPage<T>>, defaultPageSize = 10) {
	const [params, setParams] = useSearchParams()
	const [rows, setRows] = useState<T[]>([])
	const [total, setTotal] = useState(0)
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)
	const [version, setVersion] = useState(0)

	const page = Math.max(1, Number(params.get('page')) || 1)
	const pageSize = Number(params.get('size')) || defaultPageSize
	const q = params.get('q') ?? ''
	const key = params.toString()

	useEffect(() => {
		let stale = false
		const load = async () => {
			setLoading(true)
			setError(null)
			const current = new URLSearchParams(key)
			const filters = Object.fromEntries([...current].filter(([name]) => !PAGE_KEYS.includes(name)))
			try {
				const result = await fetchPage({ page, pageSize, q, filters })
				if (stale) return
				setRows(result.items)
				setTotal(result.total)
			} catch (err: unknown) {
				if (stale) return
				setRows([])
				setTotal(0)
				setError(err instanceof Error ? err.message : 'Could not load the list')
			} finally {
				if (!stale) setLoading(false)
			}
		}
		// A search is being typed: wait for a pause before asking the server.
		const timer = window.setTimeout(load, q ? TYPING_DELAY_MS : 0)
		return () => {
			stale = true
			window.clearTimeout(timer)
		}
	}, [key, page, pageSize, q, fetchPage, version])

	/** Sets or clears one value; anything but the page itself goes back to page 1. */
	const setValue = useCallback(
		(name: string, value: string) => {
			setParams(
				(previous) => {
					const next = new URLSearchParams(previous)
					if (value) next.set(name, value)
					else next.delete(name)
					if (name !== 'page') next.delete('page')
					return next
				},
				{ replace: true }
			)
		},
		[setParams]
	)

	const setFilters = useCallback(
		(values: Record<string, string>) => {
			setParams(
				(previous) => {
					const next = new URLSearchParams(previous)
					for (const [name, value] of Object.entries(values)) {
						if (value) next.set(name, value)
						else next.delete(name)
					}
					next.delete('page')
					return next
				},
				{ replace: true }
			)
		},
		[setParams]
	)

	return {
		rows,
		total,
		loading,
		error,
		page,
		pageSize,
		q,
		filter: (name: string) => params.get(name) ?? '',
		setFilter: setValue,
		setFilters,
		setSearch: (value: string) => setValue('q', value),
		setPage: (next: number) => setValue('page', next > 1 ? String(next) : ''),
		setPageSize: (size: number) => setValue('size', String(size)),
		/** Loads the same page again, after an action changed it. */
		reload: () => setVersion((v) => v + 1),
	}
}
