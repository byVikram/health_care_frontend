// src/features/admin/doctors/DoctorsPage.tsx
//
// Every verified doctor with the last 30 days' numbers. The server searches, filters, sorts and pages.
import { Box } from '@mui/material'
import { useCallback, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import AvatarTile from '../../../components/common/Avatar/AvatarTile'
import StatTile from '../../../components/common/StatTile/StatTile'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import type { DataColumn } from '../../../components/common/Table/DataTable'
import { ROUTES } from '../../../constants/routes'
import { DESK } from '../../../styles/deskTokens'
import { exportCsv } from '../shared/exportCsv'
import PeopleList from '../shared/people/PeopleList'
import { DOCUMENTS_STATE, percentText } from '../shared/people/peopleFormat'
import { useAdminList, type AdminListQuery } from '../shared/useAdminList'
import { initialsOf } from '../verification/verificationFormat'
import { getDoctors } from './doctorsService'
import type { DoctorRow, DoctorsPageData } from './types'

const SORT_NAMES: Record<string, [string, string]> = {
	rating: ['Rating, high to low', 'Rating, low to high'],
	name: ['Doctor, Z to A', 'Doctor, A to Z'],
	consults: ['Consults, most first', 'Consults, fewest first'],
	prescription_rate: ['Prescription rate, high to low', 'Prescription rate, low to high'],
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

export default function DoctorsPage() {
	const navigate = useNavigate()
	const location = useLocation()
	const [meta, setMeta] = useState<Pick<DoctorsPageData, 'summary' | 'areas'> | null>(null)
	const [exporting, setExporting] = useState(false)

	const fetchPage = useCallback(async ({ page, pageSize, q, filters }: AdminListQuery) => {
		const data = await getDoctors({ ...params(q, filters), page, page_size: pageSize })
		setMeta({ summary: data.summary, areas: data.areas })
		return data
	}, [])
	const list = useAdminList<DoctorRow>(fetchPage)

	const exportList = async () => {
		setExporting(true)
		try {
			const filters = Object.fromEntries(new URLSearchParams(location.search))
			const data = await getDoctors({ ...params(list.q, filters), page: 1, page_size: 1000 })
			exportCsv(
				'doctors',
				[
					{ header: 'Doctor', value: (row) => row.name },
					{ header: 'Speciality', value: (row) => row.speciality },
					{ header: 'Area', value: (row) => row.area },
					{ header: 'Consults (30 days)', value: (row) => row.consults },
					{ header: 'Cancelled', value: (row) => row.cancelled },
					{ header: 'No-shows', value: (row) => row.no_shows },
					{ header: 'Prescription rate %', value: (row) => row.prescription_rate },
					{ header: 'Speciality median %', value: (row) => row.speciality_median },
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

	const columns: DataColumn<DoctorRow>[] = [
		{
			key: 'name',
			header: 'Doctor',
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
					<Box>
						<Box sx={{ fontWeight: 700, color: DESK.primary, whiteSpace: 'nowrap' }}>{row.name}</Box>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>{row.speciality}</Box>
					</Box>
				</Box>
			),
		},
		{
			key: 'consults',
			header: 'Consults (30 d)',
			sortKey: 'consults',
			render: (row) => (
				<>
					<Box sx={{ fontWeight: 700 }}>{row.consults}</Box>
					<Box sx={{ fontSize: 12, color: DESK.muted, whiteSpace: 'nowrap' }}>
						{row.cancelled} cancelled · {row.no_shows} no-show
					</Box>
				</>
			),
		},
		{
			key: 'prescription_rate',
			header: 'Prescription rate',
			sortKey: 'prescription_rate',
			render: (row) => (
				<>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', whiteSpace: 'nowrap' }}>
						<Box component="span" sx={{ fontWeight: 700 }}>
							{percentText(row.prescription_rate)}
						</Box>
						{row.flag && (
							<StatusPill
								tone="wait"
								label={row.flag === 'below' ? '⚑ Below median' : '⚑ Above median'}
							/>
						)}
					</Box>
					{row.speciality_median !== null && (
						<Box sx={{ fontSize: 12, color: DESK.muted }}>Speciality median {row.speciality_median}%</Box>
					)}
				</>
			),
		},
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
	]

	const toggle = (key: string, value: string) => list.setFilter(key, list.filter(key) === value ? '' : value)

	return (
		<PeopleList
			title="Doctors"
			subtitle="Every verified doctor: consults, prescription rate, rating and documents. Click a doctor to open their record."
			tiles={
				<>
					<StatTile
						label="Active doctors"
						value={meta?.summary.active ?? '—'}
						note="Taking clinic visits and video consults"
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
						note="Can’t take new bookings"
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
				{ key: 'consults', label: 'Consults' },
				{ key: 'prescription_rate', label: 'Prescription rate' },
				{ key: 'rating', label: 'Rating' },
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
			emptyText="No doctors match these filters."
			footnote="Prescription rate is the share of completed consults with medicines. ⚑ marks doctors far from their speciality median, for review only."
			rowTint={(row) => (row.flag ? '#FDFAF2' : undefined)}
			onOpen={(row) => navigate(`${ROUTES.ADMIN.DOCTORS}/${row.id}`, { state: { list: location.search } })}
		/>
	)
}
