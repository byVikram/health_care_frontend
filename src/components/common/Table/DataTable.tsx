// src/components/common/Table/DataTable.tsx
//
// The desktop list card: an optional toolbar, the table, and a footer with "Showing x–y of z", the page size and page buttons.
// The server pages the data: this only shows the page it is given.
import { Box, Menu, MenuItem, Skeleton } from '@mui/material'
import { useState, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react'
import DeskIcon from '../Icon/DeskIcon'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'

export interface DataColumn<T> {
	key: string
	header: ReactNode
	/** Makes the header a button that sorts by this (needs `sort` on the table). */
	sortKey?: string
	render: (row: T) => ReactNode
	align?: 'left' | 'right' | 'center'
	width?: number | string
}

export interface DataPagination {
	page: number
	pageSize: number
	total: number
	pageSizeOptions?: number[]
	onPageChange: (page: number) => void
	onPageSizeChange: (size: number) => void
}

interface DataTableProps<T> {
	columns: DataColumn<T>[]
	rows: T[]
	rowKey: (row: T) => string | number
	loading?: boolean
	/** Shown instead of the rows: why the list could not be loaded. */
	error?: string | null
	emptyText?: string
	toolbar?: ReactNode
	onRowClick?: (row: T) => void
	pagination?: DataPagination
	sort?: { key: string; order: 'asc' | 'desc'; onSort: (key: string) => void }
	/** Tints the rows that are ticked. */
	isSelected?: (row: T) => boolean
	/** A background for a row that stands out (flagged for review). */
	rowTint?: (row: T) => string | undefined
	/** A line under the rows, above the page buttons. */
	footnote?: ReactNode
}

const HAIRLINE = '1px solid #E3EAEB'

/** 1 … 4 5 6 … 12: the first, the last and the pages around the current one. */
const pageItems = (page: number, pages: number): (number | null)[] => {
	const shown = [...new Set([1, page - 1, page, page + 1, pages])]
		.filter((p) => p >= 1 && p <= pages)
		.sort((a, b) => a - b)
	return shown.flatMap((p, i) => {
		const gap = p - (shown[i - 1] ?? 0)
		if (gap === 2) return [p - 1, p]
		return gap > 2 ? [null, p] : [p]
	})
}

const pageButton = (active: boolean, disabled: boolean) => ({
	minWidth: 36,
	height: 36,
	px: '6px',
	border: `1px solid ${active ? DESK.primary : DESK.lineStrong}`,
	borderRadius: '10px',
	bgcolor: active ? DESK.primary : DESK.raised,
	color: active ? DESK.raised : disabled ? DESK.fainter : DESK.ink,
	fontFamily: 'inherit',
	fontSize: 14,
	fontWeight: active ? 800 : 600,
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	cursor: disabled ? 'default' : 'pointer',
})

/** "Showing x–y of z", the page size and the page buttons; also under a list that is not a table. */
export function PageFooter({
	page,
	pageSize,
	total,
	pageSizeOptions = [10, 20, 50],
	onPageChange,
	onPageSizeChange,
}: DataPagination) {
	const [anchor, setAnchor] = useState<HTMLElement | null>(null)
	const pages = Math.max(1, Math.ceil(total / Math.max(1, pageSize)))
	const current = Math.min(Math.max(1, page), pages)
	const from = total === 0 ? 0 : (current - 1) * pageSize + 1
	const to = Math.min(current * pageSize, total)

	const step = (label: string, icon: string, target: number) => {
		const disabled = target === current
		return (
			<Box
				component="button"
				type="button"
				aria-label={label}
				disabled={disabled}
				onClick={() => onPageChange(target)}
				sx={pageButton(false, disabled)}
			>
				<DeskIcon d={icon} size={14} />
			</Box>
		)
	}

	return (
		<Box
			sx={{
				display: 'flex',
				flexWrap: 'wrap',
				alignItems: 'center',
				justifyContent: 'space-between',
				gap: '12px',
				p: '12px 16px',
				borderTop: HAIRLINE,
				fontSize: 13,
				color: DESK.muted,
			}}
		>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
				<span>
					Showing{' '}
					<Box component="b" sx={{ color: DESK.ink }}>
						{from}–{to}
					</Box>{' '}
					of{' '}
					<Box component="b" sx={{ color: DESK.ink }}>
						{total}
					</Box>
				</span>
				<Box component="span" aria-hidden="true" sx={{ color: DESK.lineStrong }}>
					|
				</Box>
				<span>Rows</span>
				<Box
					component="button"
					type="button"
					aria-haspopup="menu"
					aria-label={`Rows per page: ${pageSize}`}
					onClick={(e: MouseEvent<HTMLElement>) => setAnchor(e.currentTarget)}
					sx={{ ...pageButton(false, false), gap: '6px', px: '10px' }}
				>
					{pageSize}
					<DeskIcon d={DESK_ICONS.chevronDown} size={14} />
				</Box>
				<Menu anchorEl={anchor} open={!!anchor} onClose={() => setAnchor(null)}>
					{pageSizeOptions.map((size) => (
						<MenuItem
							key={size}
							selected={size === pageSize}
							onClick={() => {
								setAnchor(null)
								onPageSizeChange(size)
							}}
							sx={{ fontSize: 14 }}
						>
							{size}
						</MenuItem>
					))}
				</Menu>
			</Box>
			<Box component="nav" aria-label="Pagination" sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
				{step('First page', 'M17 18l-6-6 6-6M11 18l-6-6 6-6', 1)}
				{step('Previous page', DESK_ICONS.chevronLeft, Math.max(1, current - 1))}
				{pageItems(current, pages).map((item, i) =>
					item === null ? (
						<Box
							key={`gap-${i}`}
							component="span"
							aria-hidden="true"
							sx={{ width: 20, textAlign: 'center' }}
						>
							…
						</Box>
					) : (
						<Box
							key={item}
							component="button"
							type="button"
							aria-label={`Page ${item}`}
							aria-current={item === current ? 'page' : undefined}
							onClick={() => onPageChange(item)}
							sx={pageButton(item === current, false)}
						>
							{item}
						</Box>
					)
				)}
				{step('Next page', DESK_ICONS.chevronRight, Math.min(pages, current + 1))}
				{step('Last page', 'M7 18l6-6-6-6M13 18l6-6-6-6', pages)}
			</Box>
		</Box>
	)
}

export default function DataTable<T>({
	columns,
	rows,
	rowKey,
	loading = false,
	error,
	emptyText = 'Nothing to show.',
	toolbar,
	onRowClick,
	pagination,
	sort,
	isSelected,
	rowTint,
	footnote,
}: DataTableProps<T>) {
	const message = error || (!loading && rows.length === 0 ? emptyText : null)

	const openOnKey = (row: T) => (event: KeyboardEvent<HTMLTableRowElement>) => {
		if (event.target !== event.currentTarget || (event.key !== 'Enter' && event.key !== ' ')) return
		event.preventDefault()
		onRowClick?.(row)
	}

	return (
		<Box
			sx={{
				bgcolor: DESK.raised,
				border: '1px solid #DCE5E6',
				borderRadius: '16px',
				boxShadow: '0 1px 2px #12373E0F, 0 8px 20px -10px #12373E2E',
				color: DESK.ink,
			}}
		>
			{toolbar && <Box sx={{ p: '12px 16px', borderBottom: HAIRLINE }}>{toolbar}</Box>}
			<Box sx={{ overflowX: 'auto' }}>
				<Box component="table" aria-busy={loading} sx={{ width: '100%', borderCollapse: 'collapse' }}>
					<thead>
						<tr>
							{columns.map((column) => (
								<Box
									key={column.key}
									component="th"
									scope="col"
									aria-sort={
										sort && column.sortKey === sort.key
											? sort.order === 'asc'
												? 'ascending'
												: 'descending'
											: undefined
									}
									sx={{
										width: column.width,
										p: '10px 14px',
										textAlign: column.align ?? 'left',
										fontSize: 12,
										fontWeight: 700,
										letterSpacing: '0.04em',
										color: DESK.muted,
										bgcolor: '#F7F9F9',
										borderBottom: HAIRLINE,
										whiteSpace: 'nowrap',
									}}
								>
									{sort && column.sortKey ? (
										<Box
											component="button"
											type="button"
											onClick={() => sort.onSort(column.sortKey as string)}
											sx={{
												border: 0,
												p: 0,
												bgcolor: 'transparent',
												font: 'inherit',
												letterSpacing: 'inherit',
												color: sort.key === column.sortKey ? DESK.primary : 'inherit',
												display: 'inline-flex',
												alignItems: 'center',
												gap: '4px',
												cursor: 'pointer',
											}}
										>
											{column.header}
											<DeskIcon
												d={
													sort.key !== column.sortKey
														? DESK_ICONS.sortBoth
														: sort.order === 'asc'
															? DESK_ICONS.arrowUp
															: DESK_ICONS.arrowDown
												}
												size={14}
											/>
										</Box>
									) : (
										column.header
									)}
								</Box>
							))}
						</tr>
					</thead>
					<tbody>
						{loading &&
							[0, 1, 2, 3].map((i) => (
								<tr key={i}>
									{columns.map((column) => (
										<Box key={column.key} component="td" sx={{ p: '12px 14px' }}>
											<Skeleton variant="text" width="80%" />
										</Box>
									))}
								</tr>
							))}
						{!loading &&
							!error &&
							rows.map((row) => (
								<Box
									key={rowKey(row)}
									component="tr"
									tabIndex={onRowClick ? 0 : undefined}
									onClick={onRowClick ? () => onRowClick(row) : undefined}
									onKeyDown={onRowClick ? openOnKey(row) : undefined}
									sx={{
										cursor: onRowClick ? 'pointer' : 'default',
										bgcolor: isSelected?.(row) ? '#F0F7F7' : rowTint?.(row),
										'&:hover td': { bgcolor: '#F7FAFA' },
										'&:last-child td': { borderBottom: 0 },
									}}
								>
									{columns.map((column) => (
										<Box
											key={column.key}
											component="td"
											sx={{
												p: '12px 14px',
												textAlign: column.align ?? 'left',
												fontSize: 14,
												verticalAlign: 'middle',
												borderBottom: '1px solid #EEF2F2',
											}}
										>
											{column.render(row)}
										</Box>
									))}
								</Box>
							))}
					</tbody>
				</Box>
			</Box>
			{message && !loading && (
				<Box
					role={error ? 'alert' : undefined}
					sx={{ p: '40px 16px', textAlign: 'center', fontSize: 14, color: error ? DESK.danger : DESK.muted }}
				>
					{message}
				</Box>
			)}
			{footnote && !error && (
				<Box sx={{ p: '10px 16px', borderTop: HAIRLINE, fontSize: 12, color: DESK.muted }}>{footnote}</Box>
			)}
			{pagination && !error && <PageFooter {...pagination} />}
		</Box>
	)
}
