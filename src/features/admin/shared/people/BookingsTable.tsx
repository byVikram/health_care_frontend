// src/features/admin/shared/people/BookingsTable.tsx
//
// A professional's appointments or home visits: the count tiles, search, date, export and the paged table. The chosen
// count, filters and page are kept in the address bar.
import { Box } from '@mui/material'
import { useCallback, useState, type ReactNode } from 'react'
import { useLocation } from 'react-router-dom'
import FilterBar from '../../../../components/common/FilterBar/FilterBar'
import FilterSelect from '../../../../components/common/FilterBar/FilterSelect'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import DataTable, { type DataColumn } from '../../../../components/common/Table/DataTable'
import { DESK, DESK_ICONS } from '../../../../styles/deskTokens'
import { BUTTON } from '../../verification/consoleStyles'
import { exportCsv, type CsvColumn } from '../exportCsv'
import { useAdminList, type AdminListQuery } from '../useAdminList'
import CountTiles from './CountTiles'
import type { CountTab, WhenFilter } from './peopleTypes'

export interface BookingsQuery {
	tab: CountTab
	q: string
	mode: string
	when: WhenFilter
	page: number
	page_size: number
}

interface BookingsTableProps<T> {
	/** Must be stable (useCallback): a new one loads the list again. */
	fetchBookings: (query: BookingsQuery) => Promise<{ items: T[]; total: number; counts: Record<CountTab, number> }>
	columns: DataColumn<T>[]
	csv: CsvColumn<T>[]
	fileName: string
	rowKey: (row: T) => string
	/** "appointments", "visits". */
	noun: string
	/** Offers All / Clinic / Video. */
	modes?: boolean
}

const DATES = [
	{ value: '', label: 'Any date' },
	{ value: 'today', label: 'Today' },
	{ value: 'next7', label: 'Next 7 days' },
	{ value: 'last30', label: 'Last 30 days' },
]

const MODES = [
	{ value: '', label: 'All' },
	{ value: 'clinic_visit', label: 'Clinic' },
	{ value: 'video_call', label: 'Video' },
]

const queryOf = (q: string, filters: Record<string, string>) => ({
	tab: (filters.count || 'all') as CountTab,
	q,
	mode: filters.mode ?? '',
	when: (filters.when ?? '') as WhenFilter,
})

export default function BookingsTable<T>({
	fetchBookings,
	columns,
	csv,
	fileName,
	rowKey,
	noun,
	modes = false,
}: BookingsTableProps<T>) {
	const location = useLocation()
	const [counts, setCounts] = useState<Record<CountTab, number> | null>(null)
	const [exporting, setExporting] = useState(false)

	const fetchPage = useCallback(
		async ({ page, pageSize, q, filters }: AdminListQuery) => {
			const data = await fetchBookings({ ...queryOf(q, filters), page, page_size: pageSize })
			setCounts(data.counts)
			return data
		},
		[fetchBookings]
	)
	const list = useAdminList<T>(fetchPage)

	const exportList = async () => {
		setExporting(true)
		try {
			const filters = Object.fromEntries(new URLSearchParams(location.search))
			const data = await fetchBookings({ ...queryOf(list.q, filters), page: 1, page_size: 1000 })
			exportCsv(fileName, csv, data.items)
		} catch {
			// the request layer has already said why
		} finally {
			setExporting(false)
		}
	}

	const mode = list.filter('mode')
	const toolbar: ReactNode = (
		<FilterBar
			search={{ value: list.q, onChange: list.setSearch, placeholder: 'Search patient or booking ID' }}
			actions={
				<Box
					component="button"
					type="button"
					disabled={exporting || list.total === 0}
					onClick={() => void exportList()}
					sx={{
						...BUTTON,
						height: 40,
						px: '14px',
						fontSize: 14,
						fontWeight: 700,
						'&:disabled': { opacity: 0.55 },
					}}
				>
					<DeskIcon d={DESK_ICONS.download} size={16} />
					Export
				</Box>
			}
		>
			{modes && (
				<Box role="group" aria-label="Visit type" sx={{ display: 'flex', gap: '6px' }}>
					{MODES.map((option) => {
						const on = mode === option.value
						return (
							<Box
								key={option.label}
								component="button"
								type="button"
								aria-pressed={on}
								onClick={() => list.setFilter('mode', option.value)}
								sx={{
									...BUTTON,
									height: 40,
									px: '12px',
									fontSize: 13,
									fontWeight: 700,
									...(on
										? { bgcolor: DESK.primarySoft, borderColor: DESK.primary, color: DESK.primary }
										: {}),
								}}
							>
								{option.label}
							</Box>
						)
					})}
				</Box>
			)}
			<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
				{list.total} {noun}
			</Box>
			<FilterSelect
				label="Date"
				emptyText="Date"
				value={list.filter('when')}
				options={DATES}
				onChange={(value) => list.setFilter('when', value)}
			/>
		</FilterBar>
	)

	return (
		<>
			<CountTiles
				counts={counts}
				value={(list.filter('count') || 'all') as CountTab}
				onChange={(value) => list.setFilter('count', value === 'all' ? '' : value)}
			/>
			<DataTable
				columns={columns}
				rows={list.rows}
				rowKey={rowKey}
				loading={list.loading}
				error={list.error}
				emptyText={`No ${noun} here.`}
				toolbar={toolbar}
				pagination={{
					page: list.page,
					pageSize: list.pageSize,
					total: list.total,
					onPageChange: list.setPage,
					onPageSizeChange: list.setPageSize,
				}}
			/>
		</>
	)
}
