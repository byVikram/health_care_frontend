// src/features/admin/shared/people/PeopleList.tsx
//
// The frame the Doctors, Ancillary providers and Patients lists share: title, count tiles, the "All / Needs attention"
// choice, search and filters, the column chooser, export and the paged table.
import { Box, Checkbox, Menu, MenuItem } from '@mui/material'
import { useState, type MouseEvent, type ReactNode } from 'react'
import FilterBar from '../../../../components/common/FilterBar/FilterBar'
import FilterSelect, { type FilterOption } from '../../../../components/common/FilterBar/FilterSelect'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import DataTable, { type DataColumn } from '../../../../components/common/Table/DataTable'
import { DESK, DESK_ICONS } from '../../../../styles/deskTokens'
import { BUTTON } from '../../verification/consoleStyles'
import type { useAdminList } from '../useAdminList'

export interface ListFilter {
	key: string
	label: string
	/** The first option is the "any" one (value ''). */
	options: FilterOption[]
	/** What the button says while nothing is chosen (the label otherwise). */
	emptyText?: string
}

interface PeopleListProps<T> {
	title: string
	subtitle: string
	tiles?: ReactNode
	/** Shown in place of the search and the table (another tab of the same page). */
	content?: ReactNode
	banner?: ReactNode
	list: ReturnType<typeof useAdminList<T>>
	rowKey: (row: T) => string
	columns: DataColumn<T>[]
	/** Keys of the columns the chooser can hide. */
	optionalColumns: { key: string; label: string }[]
	searchPlaceholder: string
	filters: ListFilter[]
	/** Offers "Show: All / Needs attention". */
	attention?: boolean
	/** How many need attention, beside that choice. */
	attentionCount?: number
	/** A date filter after the others: its control, the chip it shows, and the values that clear it. */
	date?: { control: ReactNode; chip: string | null; clear: Record<string, string> }
	/** A choice above the table, on the left of "Show". */
	tabs?: ReactNode
	/** How each sort reads: [descending, ascending]. */
	sortNames: Record<string, [string, string]>
	defaultSort: string
	defaultOrder?: 'asc' | 'desc'
	/** Controls at the right of the title (the day being looked at). */
	headerActions?: ReactNode
	/** A column to the right of the table (what needs someone to step in). */
	side?: ReactNode
	onExport?: () => void
	exporting?: boolean
	emptyText: string
	footnote?: ReactNode
	rowTint?: (row: T) => string | undefined
	/** Left out: a row does not open anything. */
	onOpen?: (row: T) => void
}

const TOOL = { ...BUTTON, height: 40, px: '14px', fontSize: 14, fontWeight: 700 }

export default function PeopleList<T>({
	title,
	subtitle,
	tiles,
	content,
	banner,
	list,
	rowKey,
	columns,
	optionalColumns,
	searchPlaceholder,
	filters,
	attention = false,
	attentionCount,
	date,
	tabs,
	sortNames,
	defaultSort,
	defaultOrder = 'desc',
	side,
	headerActions,
	onExport,
	exporting = false,
	emptyText,
	footnote,
	rowTint,
	onOpen,
}: PeopleListProps<T>) {
	const [hidden, setHidden] = useState<string[]>([])
	const [columnsAnchor, setColumnsAnchor] = useState<HTMLElement | null>(null)

	const sortKey = list.filter('sort') || defaultSort
	const order = (list.filter('order') || defaultOrder) === 'asc' ? 'asc' : 'desc'
	const show = list.filter('show') || 'all'

	const chips = [
		...(list.q ? [{ key: 'q', label: `Search: ${list.q}` }] : []),
		...filters
			.filter((filter) => list.filter(filter.key))
			.map((filter) => ({
				key: filter.key,
				label: `${filter.label}: ${filter.options.find((o) => o.value === list.filter(filter.key))?.label ?? list.filter(filter.key)}`,
			})),
		...(date?.chip ? [{ key: 'date', label: date.chip }] : []),
	]

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', color: DESK.ink }}>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: '12px' }}>
				<Box sx={{ flex: '1 1 420px' }}>
					<Box component="h1" sx={{ m: 0, fontSize: 26, fontWeight: 800 }}>
						{title}
					</Box>
					<Box sx={{ fontSize: 14, color: DESK.muted }}>{subtitle}</Box>
				</Box>
				{headerActions}
			</Box>

			{tiles && <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>{tiles}</Box>}

			{banner}

			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
				{tabs && !attention && <Box>{tabs}</Box>}
				{attention && (
					<Box
						role="group"
						aria-label="Show"
						sx={{
							display: 'flex',
							flexWrap: 'wrap',
							justifyContent: 'flex-end',
							alignItems: 'center',
							gap: '6px',
						}}
					>
						{tabs && <Box sx={{ mr: 'auto' }}>{tabs}</Box>}
						<Box component="span" sx={{ fontSize: 13, fontWeight: 600, color: DESK.muted, mr: '6px' }}>
							Show
						</Box>
						{[
							{ value: 'all', label: 'All' },
							{
								value: 'attention',
								label: attentionCount ? `Needs attention · ${attentionCount}` : 'Needs attention',
							},
						].map((option) => {
							const on = show === option.value
							return (
								<Box
									key={option.value}
									component="button"
									type="button"
									aria-pressed={on}
									onClick={() => list.setFilter('show', option.value === 'all' ? '' : option.value)}
									sx={{
										...BUTTON,
										height: 36,
										px: '12px',
										fontSize: 13,
										fontWeight: 700,
										...(on
											? {
													bgcolor: DESK.primarySoft,
													borderColor: DESK.primary,
													color: DESK.primary,
												}
											: {}),
									}}
								>
									{option.label}
								</Box>
							)
						})}
					</Box>
				)}

				{content ?? (
					<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: '16px' }}>
						<Box sx={{ flex: '999 1 640px', minWidth: 0 }}>
							<DataTable
								columns={columns.filter((column) => !hidden.includes(column.key))}
								rows={list.rows}
								rowKey={rowKey}
								loading={list.loading}
								error={list.error}
								emptyText={emptyText}
								onRowClick={onOpen}
								rowTint={rowTint}
								footnote={footnote}
								sort={{
									key: sortKey,
									order,
									onSort: (key) =>
										list.setFilters({
											sort: key,
											order: key === sortKey && order === 'desc' ? 'asc' : 'desc',
										}),
								}}
								pagination={{
									page: list.page,
									pageSize: list.pageSize,
									total: list.total,
									onPageChange: list.setPage,
									onPageSizeChange: list.setPageSize,
								}}
								toolbar={
									<Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
										<FilterBar
											search={{
												value: list.q,
												onChange: list.setSearch,
												placeholder: searchPlaceholder,
											}}
											actions={
												<>
													<Box
														component="button"
														type="button"
														aria-haspopup="menu"
														onClick={(event: MouseEvent<HTMLElement>) =>
															setColumnsAnchor(event.currentTarget)
														}
														sx={TOOL}
													>
														<DeskIcon d={DESK_ICONS.columns} size={16} />
														Columns
													</Box>
													{onExport && (
														<Box
															component="button"
															type="button"
															disabled={exporting || list.total === 0}
															onClick={onExport}
															sx={{ ...TOOL, '&:disabled': { opacity: 0.55 } }}
														>
															<DeskIcon d={DESK_ICONS.download} size={16} />
															Export
														</Box>
													)}
												</>
											}
										>
											{filters.map((filter) => (
												<FilterSelect
													key={filter.key}
													label={filter.label}
													emptyText={filter.emptyText ?? filter.label}
													value={list.filter(filter.key)}
													options={filter.options}
													onChange={(value) => list.setFilter(filter.key, value)}
												/>
											))}
											{date?.control}
										</FilterBar>

										<Box
											sx={{
												display: 'flex',
												flexWrap: 'wrap',
												alignItems: 'center',
												gap: '8px',
												minHeight: 30,
												fontSize: 13,
											}}
										>
											{chips.length === 0 && (
												<Box sx={{ color: DESK.faint }}>No filters applied</Box>
											)}
											{chips.map((chip) => (
												<Box
													key={chip.key}
													component="button"
													type="button"
													aria-label={`Remove filter ${chip.label}`}
													onClick={() =>
														chip.key === 'date' && date
															? list.setFilters(date.clear)
															: list.setFilter(chip.key, '')
													}
													sx={{
														border: `1px solid ${DESK.primary}`,
														borderRadius: '999px',
														bgcolor: DESK.primarySoft,
														color: DESK.ink,
														font: 'inherit',
														fontWeight: 600,
														px: '10px',
														py: '2px',
														cursor: 'pointer',
													}}
												>
													{chip.label} ×
												</Box>
											))}
											{chips.length > 0 && (
												<Box
													component="button"
													type="button"
													onClick={() =>
														list.setFilters({
															...Object.fromEntries(chips.map((chip) => [chip.key, ''])),
															...date?.clear,
														})
													}
													sx={{
														border: 0,
														bgcolor: 'transparent',
														color: DESK.primary,
														font: 'inherit',
														fontWeight: 700,
														cursor: 'pointer',
													}}
												>
													Clear all
												</Box>
											)}
											<Box sx={{ flexGrow: 1 }} />
											<Box sx={{ color: DESK.muted }}>
												Sorted by{' '}
												<Box component="b" sx={{ color: DESK.ink }}>
													{sortNames[sortKey]?.[order === 'desc' ? 0 : 1] ?? sortKey}
												</Box>
											</Box>
										</Box>
									</Box>
								}
							/>
						</Box>
						{side && <Box sx={{ flex: '1 1 220px', minWidth: 0 }}>{side}</Box>}
					</Box>
				)}
			</Box>

			<Menu anchorEl={columnsAnchor} open={!!columnsAnchor} onClose={() => setColumnsAnchor(null)}>
				{optionalColumns.map((column) => (
					<MenuItem
						key={column.key}
						role="menuitemcheckbox"
						aria-checked={!hidden.includes(column.key)}
						onClick={() =>
							setHidden((current) =>
								current.includes(column.key)
									? current.filter((key) => key !== column.key)
									: [...current, column.key]
							)
						}
						sx={{ fontSize: 14, gap: '8px' }}
					>
						<Checkbox size="small" checked={!hidden.includes(column.key)} tabIndex={-1} sx={{ p: 0 }} />
						{column.label}
					</MenuItem>
				))}
			</Menu>
		</Box>
	)
}
