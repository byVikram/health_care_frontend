// src/features/admin/providers/ProvidersPage.tsx
//
// Every verified nurse, physiotherapist and care attendant. The server searches, filters, sorts and pages.
import { Box } from '@mui/material'
import { useCallback, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AvatarTile from '../../../components/common/Avatar/AvatarTile'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import StatTile from '../../../components/common/StatTile/StatTile'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import type { DataColumn } from '../../../components/common/Table/DataTable'
import { ROUTES } from '../../../constants/routes'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { exportCsv } from '../shared/exportCsv'
import PeopleList from '../shared/people/PeopleList'
import { DOCUMENTS_STATE } from '../shared/people/peopleFormat'
import { useAdminList, type AdminListQuery } from '../shared/useAdminList'
import { initialsOf } from '../verification/verificationFormat'
import { getProviders } from './providersService'
import type { ProviderRow, ProvidersPageData } from './types'

const SORT_NAMES: Record<string, [string, string]> = {
	rating: ['Rating, high to low', 'Rating, low to high'],
	name: ['Provider, Z to A', 'Provider, A to Z'],
	visits: ['Visits, most first', 'Visits, fewest first'],
}

const params = (q: string, filters: Record<string, string>) => ({
	q: q || undefined,
	status: filters.status || undefined,
	documents: filters.documents || undefined,
	area: filters.area || undefined,
	show: filters.show || undefined,
	sort: filters.sort || undefined,
	order: filters.order || undefined,
})

const training = (row: ProviderRow) =>
	[row.qualifications, row.experience_years && `${row.experience_years} yrs`].filter(Boolean).join(' · ')

export default function ProvidersPage() {
	const navigate = useNavigate()
	const location = useLocation()
	const [meta, setMeta] = useState<Pick<ProvidersPageData, 'summary' | 'areas'> | null>(null)
	const [exporting, setExporting] = useState(false)

	const fetchPage = useCallback(async ({ page, pageSize, q, filters }: AdminListQuery) => {
		const data = await getProviders({ ...params(q, filters), page, page_size: pageSize })
		setMeta({ summary: data.summary, areas: data.areas })
		return data
	}, [])
	const list = useAdminList<ProviderRow>(fetchPage)

	const exportList = async () => {
		setExporting(true)
		try {
			const filters = Object.fromEntries(new URLSearchParams(location.search))
			const data = await getProviders({ ...params(list.q, filters), page: 1, page_size: 1000 })
			exportCsv(
				'ancillary-providers',
				[
					{ header: 'Provider', value: (row) => row.name },
					{ header: 'Type', value: (row) => row.speciality },
					{ header: 'Qualifications', value: (row) => row.qualifications },
					{ header: 'Experience (years)', value: (row) => row.experience_years },
					{ header: 'Area', value: (row) => row.area },
					{ header: 'Visits (30 days)', value: (row) => row.visits },
					{ header: 'Rating', value: (row) => row.rating },
					{ header: 'Reviews', value: (row) => row.reviews },
					{ header: 'Documents', value: (row) => DOCUMENTS_STATE[row.documents].label },
					{ header: 'Status', value: (row) => (row.suspended ? 'Suspended' : 'Active') },
				],
				data.items
			)
		} catch {
			// the request layer has already said why
		} finally {
			setExporting(false)
		}
	}

	const open = (row: ProviderRow) =>
		navigate(`${ROUTES.ADMIN.PROVIDERS}/${row.id}`, { state: { list: location.search } })

	const columns: DataColumn<ProviderRow>[] = [
		{
			key: 'name',
			header: 'Provider',
			sortKey: 'name',
			render: (row) => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
					<AvatarTile
						src={row.avatar}
						initials={initialsOf(row.name)}
						size={32}
						radius="round"
						bg={DESK.primarySoft}
						ink={DESK.primary}
					/>
					<Box sx={{ fontWeight: 700, color: DESK.primary, whiteSpace: 'nowrap' }}>{row.name}</Box>
				</Box>
			),
		},
		{
			key: 'type',
			header: 'Type',
			render: (row) => (
				<>
					<Box sx={{ fontWeight: 600 }}>{row.speciality || '—'}</Box>
					<Box sx={{ fontSize: 12, color: DESK.muted }}>{training(row)}</Box>
				</>
			),
		},
		{ key: 'area', header: 'Area', render: (row) => row.area || '—' },
		{
			key: 'rating',
			header: 'Rating',
			sortKey: 'rating',
			render: (row) =>
				row.rating === null ? (
					<Box sx={{ fontSize: 13, color: DESK.muted }}>No reviews</Box>
				) : (
					<Box sx={{ whiteSpace: 'nowrap' }}>
						<Box component="span" sx={{ color: '#E0A100' }}>
							★
						</Box>{' '}
						<b>{row.rating}</b>{' '}
						<Box component="span" sx={{ color: DESK.muted }}>
							({row.reviews})
						</Box>
					</Box>
				),
		},
		{
			key: 'visits',
			header: 'Visits (30 d)',
			sortKey: 'visits',
			render: (row) => <Box sx={{ fontWeight: 700 }}>{row.visits}</Box>,
		},
		{
			key: 'documents',
			header: 'Documents',
			render: (row) => (
				<StatusPill
					size="md"
					tone={DOCUMENTS_STATE[row.documents].tone}
					label={DOCUMENTS_STATE[row.documents].label}
				/>
			),
		},
		{
			key: 'status',
			header: 'Status',
			render: (row) => (
				<StatusPill
					size="md"
					tone={row.suspended ? 'bad' : 'ok'}
					label={row.suspended ? 'Suspended' : 'Active'}
				/>
			),
		},
		{
			key: 'open',
			header: '',
			width: 48,
			render: () => <DeskIcon d={DESK_ICONS.chevronRight} size={16} />,
		},
	]

	const toggle = (key: string, value: string) => list.setFilter(key, list.filter(key) === value ? '' : value)

	return (
		<PeopleList
			title="Ancillary providers"
			subtitle="Verified nurses, physiotherapists and care attendants. Track ratings and documents, and suspend or reactivate a provider."
			tiles={
				<>
					<StatTile
						label="Active ancillary providers"
						value={meta?.summary.active ?? '—'}
						note="Nurses, physios and care attendants"
						selected={list.filter('status') === 'active'}
						onClick={() => toggle('status', 'active')}
					/>
					<StatTile
						label="Re-upload asked"
						value={meta?.summary.reupload ?? '—'}
						note="Waiting for the provider"
						noteColor={DESK.warning}
						selected={list.filter('documents') === 'reupload'}
						onClick={() => toggle('documents', 'reupload')}
					/>
					<StatTile
						label="Suspended"
						value={meta?.summary.suspended ?? '—'}
						note="Can’t take new requests"
						noteColor={DESK.danger}
						selected={list.filter('status') === 'suspended'}
						onClick={() => toggle('status', 'suspended')}
					/>
				</>
			}
			list={list}
			rowKey={(row) => row.id}
			columns={columns}
			optionalColumns={[
				{ key: 'type', label: 'Type' },
				{ key: 'area', label: 'Area' },
				{ key: 'rating', label: 'Rating' },
				{ key: 'visits', label: 'Visits' },
				{ key: 'documents', label: 'Documents' },
			]}
			searchPlaceholder="Search name or provider ID"
			filters={[
				{
					key: 'status',
					label: 'Status',
					options: [
						{ value: '', label: 'Any status' },
						{ value: 'active', label: 'Active' },
						{ value: 'suspended', label: 'Suspended' },
					],
				},
				{
					key: 'documents',
					label: 'Documents',
					options: [
						{ value: '', label: 'Any documents' },
						...Object.entries(DOCUMENTS_STATE).map(([value, state]) => ({ value, label: state.label })),
					],
				},
				{
					key: 'area',
					label: 'Area',
					options: [
						{ value: '', label: 'Any area' },
						...(meta?.areas ?? []).map((a) => ({ value: a, label: a })),
					],
				},
			]}
			attention
			sortNames={SORT_NAMES}
			defaultSort="rating"
			onExport={() => void exportList()}
			exporting={exporting}
			emptyText="No providers match these filters."
			onOpen={open}
		/>
	)
}
