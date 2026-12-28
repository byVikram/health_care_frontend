// src/features/admin/orders/OrdersPage.tsx
//
// The Lab orders and Pharmacy orders lists: today's figures and every order, by counts only.
import { Box } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DateRangeFilter from '../../../components/common/FilterBar/DateRangeFilter'
import { rangeFrom, rangeParams, rangeText } from '../../../components/common/FilterBar/dateRange'
import StatTile from '../../../components/common/StatTile/StatTile'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import type { DataColumn } from '../../../components/common/Table/DataTable'
import UnderlineTabs from '../../../components/common/Tabs/UnderlineTabs'
import { DESK } from '../../../styles/deskTokens'
import { BUTTON } from '../verification/consoleStyles'
import { exportCsv } from '../shared/exportCsv'
import PeopleList from '../shared/people/PeopleList'
import { rupees } from '../shared/people/peopleFormat'
import SplitBar from '../shared/SplitBar'
import { useAdminList, type AdminListQuery } from '../shared/useAdminList'
import {
	countsText,
	doctorTitle,
	KIND_PAGE,
	paymentText,
	prescriptionText,
	stampText,
	statusOf,
	TYPE_LABEL,
} from './orderFormat'
import { getOrderStats, listOrders } from './ordersService'
import type { OrderKind, OrderRow, OrderStats } from './types'

const EXPORT_LIMIT = 1000

/** The range and the date it is about, as the address bar holds them. */
const dateOf = (kind: OrderKind, filters: Record<string, string>) => ({
	range: rangeFrom(filters, KIND_PAGE[kind].defaultPeriod),
	by: filters.by ?? 'order',
})

const paramsOf = (kind: OrderKind, { q, filters }: Pick<AdminListQuery, 'q' | 'filters'>) => {
	const { range, by } = dateOf(kind, filters)
	return {
		q,
		status: filters.status,
		partner: filters.partner,
		city: filters.city,
		source: filters.source,
		order_type: filters.type,
		date_from: range.from,
		date_to: range.to,
		date_by: by,
		show: filters.show,
		sort: filters.sort ?? (kind === 'lab' ? 'slot' : 'placed'),
		order: filters.order ?? 'asc',
	}
}

const fetchLab = (query: AdminListQuery) =>
	listOrders('lab', { ...paramsOf('lab', query), page: query.page, page_size: query.pageSize })
const fetchPharmacy = (query: AdminListQuery) =>
	listOrders('pharmacy', { ...paramsOf('pharmacy', query), page: query.page, page_size: query.pageSize })

const under = { fontSize: 12, color: DESK.muted } as const

const BAR: Record<OrderKind, { key: string; label: string; color: string }[]> = {
	lab: [
		{ key: 'scheduled', label: 'scheduled', color: DESK.mint },
		{ key: 'collected', label: 'sample collected', color: DESK.primary },
		{ key: 'processing', label: 'processing', color: DESK.lilac },
		{ key: 'ready', label: 'report ready', color: DESK.success },
		{ key: 'attention', label: 'needs attention', color: DESK.warning },
		{ key: 'cancelled', label: 'cancelled', color: DESK.danger },
	],
	pharmacy: [
		{ key: 'waiting', label: 'with the pharmacy', color: DESK.mint },
		{ key: 'packed', label: 'packed', color: DESK.lilac },
		{ key: 'out', label: 'out for delivery', color: DESK.primary },
		{ key: 'delivered', label: 'delivered', color: DESK.success },
		{ key: 'attention', label: 'needs attention', color: DESK.warning },
		{ key: 'cancelled', label: 'cancelled', color: DESK.danger },
	],
}

export default function OrdersPage({ kind }: { kind: OrderKind }) {
	const page = KIND_PAGE[kind]
	const lab = kind === 'lab'
	const navigate = useNavigate()
	const list = useAdminList<OrderRow>(lab ? fetchLab : fetchPharmacy)
	const [stats, setStats] = useState<OrderStats | null>(null)
	const [exporting, setExporting] = useState(false)
	const { range, by } = dateOf(
		kind,
		Object.fromEntries(
			['period', 'from', 'to', 'by'].map((name) => [name, list.filter(name)]).filter(([, value]) => value)
		)
	)
	// "today", "last 7 days", "14 Nov – 20 Nov 2026"
	const periodName =
		range.preset === 'custom'
			? rangeText(range)
			: range.preset === 'all'
				? 'all time'
				: rangeText(range).toLowerCase()

	useEffect(() => {
		let stale = false
		const load = async () => {
			try {
				const figures = await getOrderStats(kind, { date_from: range.from, date_to: range.to, date_by: by })
				if (!stale) setStats(figures)
			} catch {
				// the request layer has already said why; the list still works
			}
		}
		void load()
		return () => {
			stale = true
		}
	}, [kind, range.from, range.to, by])

	const open = useCallback((row: OrderRow) => navigate(page.orderRoute.replace(':id', row.id)), [navigate, page])

	const exportAll = async () => {
		setExporting(true)
		try {
			const query = {
				q: list.q,
				filters: Object.fromEntries(
					[
						'status',
						'partner',
						'city',
						'source',
						'type',
						'period',
						'from',
						'to',
						'by',
						'show',
						'sort',
						'order',
					]
						.map((name) => [name, list.filter(name)])
						.filter(([, value]) => value)
				),
			}
			const rows: OrderRow[] = []
			for (let at = 1; rows.length < EXPORT_LIMIT; at += 1) {
				const found = await listOrders(kind, { ...paramsOf(kind, query), page: at, page_size: 100 })
				rows.push(...found.items)
				if (!found.items.length || rows.length >= found.total) break
			}
			exportCsv(
				lab ? 'lab-orders' : 'pharmacy-orders',
				[
					{ header: 'Order', value: (row) => row.code },
					{ header: 'Type', value: (row) => TYPE_LABEL[row.order_type] ?? row.order_type },
					{ header: 'Patient', value: (row) => row.patient_name },
					{ header: 'City', value: (row) => row.city },
					{ header: lab ? 'Tests' : 'Medicines', value: (row) => countsText(kind, row) },
					{ header: page.partnerLabel, value: (row) => row.partner },
					{ header: 'Placed', value: (row) => row.placed_at },
					{
						header: lab ? 'Slot' : 'Expected by',
						value: (row) => (lab ? row.appointment_at : row.expected_by),
					},
					{ header: 'Status', value: (row) => statusOf(row.status).label },
					{ header: 'Needs attention', value: (row) => row.attention },
					{ header: 'Amount', value: (row) => row.amount },
				],
				rows
			)
		} catch {
			// the request layer has already shown the server's reason
		} finally {
			setExporting(false)
		}
	}

	const columns: DataColumn<OrderRow>[] = [
		{
			key: 'order',
			header: 'Order',
			render: (row) => (
				<Box sx={{ whiteSpace: 'nowrap' }}>
					<Box component="b" sx={{ fontSize: 13, color: DESK.primary }}>
						{row.code}
					</Box>
					<Box sx={under}>{TYPE_LABEL[row.order_type] ?? row.order_type}</Box>
				</Box>
			),
		},
		{
			key: 'patient',
			header: 'Patient',
			sortKey: 'patient',
			render: (row) => (
				<Box sx={{ minWidth: 100 }}>
					<Box sx={{ fontWeight: 700 }}>{row.patient_name ?? '—'}</Box>
					<Box sx={under}>{row.holder_name ? `Family of ${row.holder_name}` : (row.city ?? '—')}</Box>
				</Box>
			),
		},
		{
			key: 'items',
			header: lab ? 'Tests' : 'Items',
			render: (row) => (
				<Box sx={{ minWidth: lab ? 110 : 150 }}>
					<div>{countsText(kind, row)}</div>
					{!lab && <Box sx={under}>{prescriptionText(row)}</Box>}
					<Box sx={{ ...under, color: row.doctor_name ? DESK.primary : DESK.muted }}>
						{row.doctor_name ? `Rx · ${doctorTitle(row.doctor_name)}` : 'Self-ordered'}
					</Box>
				</Box>
			),
		},
		{
			key: 'partner',
			header: page.partnerLabel,
			render: (row) => <Box sx={{ minWidth: 90 }}>{row.partner ?? '—'}</Box>,
		},
		lab
			? {
					key: 'slot',
					header: 'Slot',
					sortKey: 'slot',
					render: (row) => <Box sx={{ whiteSpace: 'nowrap' }}>{stampText(row.appointment_at)}</Box>,
				}
			: {
					key: 'placed',
					header: 'Placed',
					sortKey: 'placed',
					render: (row) => (
						<Box sx={{ whiteSpace: 'nowrap' }}>
							<div>{stampText(row.placed_at)}</div>
							{row.expected_by && <Box sx={under}>Due {stampText(row.expected_by)}</Box>}
						</Box>
					),
				},
		{
			key: 'status',
			header: 'Status',
			sortKey: 'status',
			render: (row) =>
				row.attention ? (
					<Box>
						<StatusPill label={row.attention} tone="bad" size="md" />
						{row.status !== 'needs_attention' && <Box sx={under}>{statusOf(row.status).label}</Box>}
					</Box>
				) : (
					<StatusPill {...statusOf(row.status)} size="md" />
				),
		},
		{
			key: 'amount',
			header: 'Amount',
			sortKey: 'amount',
			render: (row) => (
				<Box sx={{ whiteSpace: 'nowrap' }}>
					<Box sx={{ fontWeight: 700 }}>{rupees(row.amount)}</Box>
					<Box sx={under}>{paymentText(kind, row.payment_status)}</Box>
				</Box>
			),
		},
		{
			key: 'actions',
			header: '',
			align: 'right',
			render: (row) => (
				<Box
					component="button"
					type="button"
					aria-label={`View order ${row.code}`}
					onClick={(event: React.MouseEvent) => {
						event.stopPropagation()
						open(row)
					}}
					sx={{ ...BUTTON, height: 34, px: '12px', fontSize: 13, fontWeight: 700 }}
				>
					View
				</Box>
			),
		},
	]

	const attention = stats?.needs_attention
	const any = (label: string) => ({ value: '', label })
	const same = (values: string[]) => values.map((value) => ({ value, label: value }))

	return (
		<PeopleList
			title={page.title}
			subtitle={page.subtitle}
			tiles={
				<>
					<StatTile
						label={`Orders · ${periodName}`}
						value={stats?.total ?? '—'}
						note={
							lab && stats
								? `${stats.by_type.HOME_SAMPLE ?? 0} home sample · ${stats.by_type.CENTER_VISIT ?? 0} at lab`
								: undefined
						}
					/>
					<StatTile
						label="Needs attention"
						value={attention ?? '—'}
						note={lab ? 'No collector, late or report overdue' : 'Late or not confirmed'}
						noteColor={attention ? DESK.danger : undefined}
						selected={list.filter('show') === 'attention'}
						onClick={() => list.setFilter('show', list.filter('show') === 'attention' ? '' : 'attention')}
					/>
					<StatTile label={lab ? 'Reports delivered' : 'Delivered'} value={stats?.done ?? '—'} />
					<StatTile label="Cancelled" value={stats?.cancelled ?? '—'} />
				</>
			}
			banner={
				<SplitBar
					title={`${page.title} · ${periodName}`}
					caption={stats ? `${stats.total} orders` : ''}
					parts={BAR[kind].map((part) => ({ ...part, value: stats?.bar[part.key] }))}
				/>
			}
			tabs={
				lab ? (
					<UnderlineTabs
						accent
						ariaLabel="Where the sample is taken"
						value={list.filter('type') || 'all'}
						options={[
							{ value: 'all', label: stats ? `All ${stats.total}` : 'All' },
							{
								value: 'HOME_SAMPLE',
								label: stats ? `Home sample ${stats.by_type.HOME_SAMPLE ?? 0}` : 'Home sample',
							},
							{
								value: 'CENTER_VISIT',
								label: stats ? `At lab ${stats.by_type.CENTER_VISIT ?? 0}` : 'At lab',
							},
						]}
						onChange={(value) => list.setFilter('type', value === 'all' ? '' : value)}
					/>
				) : undefined
			}
			attention
			attentionCount={attention}
			date={{
				control: (
					<DateRangeFilter
						value={range}
						by={by}
						byOptions={page.dateBy}
						forward={lab}
						onApply={(next, nextBy) =>
							list.setFilters({
								...rangeParams(next, page.defaultPeriod),
								by: nextBy === 'order' ? '' : nextBy,
							})
						}
					/>
				),
				chip:
					range.preset === 'all'
						? null
						: `${page.dateBy.find((option) => option.value === by)?.label ?? 'Date'}: ${rangeText(range)}`,
				clear: { period: 'all', from: '', to: '', by: '' },
			}}
			list={list}
			rowKey={(row) => row.id}
			columns={columns}
			optionalColumns={[
				{ key: 'partner', label: page.partnerLabel },
				{ key: 'amount', label: 'Amount' },
			]}
			searchPlaceholder="Order ID, patient or phone"
			filters={[
				{
					key: 'status',
					label: 'Status',
					options: [
						any('Any status'),
						...page.statuses.map((value) => ({ value, label: statusOf(value).label })),
					],
				},
				{
					key: 'partner',
					label: page.partnerLabel,
					options: [any(`Any ${page.partnerLabel.toLowerCase()}`), ...same(stats?.partners ?? [])],
				},
				{
					key: 'source',
					label: 'Source',
					options: [
						any('Any source'),
						{ value: 'visit', label: 'From a consultation' },
						{ value: 'self', label: 'Self-ordered' },
					],
				},
				{ key: 'city', label: 'City', options: [any('Any city'), ...same(stats?.cities ?? [])] },
			]}
			sortNames={{
				patient: ['patient, Z to A', 'patient, A to Z'],
				slot: ['Slot, latest first', 'Slot, soonest first'],
				placed: ['Placed, newest first', 'Placed, oldest first'],
				status: ['status, Z to A', 'status, A to Z'],
				amount: ['amount, highest first', 'amount, lowest first'],
			}}
			defaultSort={lab ? 'slot' : 'placed'}
			defaultOrder="asc"
			onExport={() => void exportAll()}
			exporting={exporting}
			emptyText="No orders match."
			rowTint={(row) => (row.attention ? '#FFF8F6' : undefined)}
			onOpen={open}
		/>
	)
}
