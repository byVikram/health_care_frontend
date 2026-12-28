// src/features/admin/patients/PatientsPage.tsx
//
// Looking up a patient (an account holder) by phone, name, email or booking id. There is no export: the list is for
// finding one person.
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
import PeopleList from '../shared/people/PeopleList'
import { minutesAgoText } from '../shared/people/peopleFormat'
import { useAdminList, type AdminListQuery } from '../shared/useAdminList'
import { BUTTON } from '../verification/consoleStyles'
import { initialsOf } from '../verification/verificationFormat'
import { getPatients } from './patientsService'
import type { PatientRow, PatientsPageData } from './types'

const SORT_NAMES: Record<string, [string, string]> = {
	active: ['Last active, most recent first', 'Last active, longest ago first'],
	name: ['Patient, Z to A', 'Patient, A to Z'],
}

const number = (value: number | undefined) => value?.toLocaleString('en-IN') ?? '—'

export default function PatientsPage() {
	const navigate = useNavigate()
	const location = useLocation()
	const [meta, setMeta] = useState<Pick<PatientsPageData, 'summary' | 'cities'> | null>(null)

	const fetchPage = useCallback(async ({ page, pageSize, q, filters }: AdminListQuery) => {
		const data = await getPatients({
			q: q || undefined,
			city: filters.city || undefined,
			active: filters.active || undefined,
			status: filters.status || undefined,
			sort: filters.sort || undefined,
			order: filters.order || undefined,
			page,
			page_size: pageSize,
		})
		setMeta({ summary: data.summary, cities: data.cities })
		return data
	}, [])
	const list = useAdminList<PatientRow>(fetchPage)

	const open = (row: PatientRow) =>
		navigate(`${ROUTES.ADMIN.PATIENTS}/${row.id}`, { state: { list: location.search } })

	const columns: DataColumn<PatientRow>[] = [
		{
			key: 'name',
			header: 'Patient',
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
					<Box sx={{ fontWeight: 700, color: DESK.primary }}>{row.name}</Box>
					{row.suspended && <StatusPill tone="bad" label="Suspended" />}
				</Box>
			),
		},
		{
			key: 'phone',
			header: 'Phone',
			render: (row) => <Box sx={{ whiteSpace: 'nowrap' }}>{row.phone || '—'}</Box>,
		},
		{ key: 'bookings', header: 'Bookings', render: (row) => `${row.upcoming} upcoming` },
		{
			key: 'active',
			header: 'Last active',
			sortKey: 'active',
			render: (row) => <Box sx={{ color: DESK.muted }}>{minutesAgoText(row.last_active_minutes_ago)}</Box>,
		},
		{
			key: 'open',
			header: '',
			width: 62,
			render: (row) => (
				<Box
					component="button"
					type="button"
					aria-label={`Open ${row.name}`}
					onClick={(event) => {
						event.stopPropagation()
						open(row)
					}}
					sx={{ ...BUTTON, width: 34, height: 34, p: 0, color: DESK.primary }}
				>
					<DeskIcon d={DESK_ICONS.eye} size={17} />
				</Box>
			),
		},
	]

	const onlySuspended = list.filter('status') === 'suspended'

	return (
		<PeopleList
			title="Patients"
			subtitle="Look up a patient, see their bookings and fix problems on their behalf."
			tiles={
				<>
					<StatTile
						label="Total patients"
						value={number(meta?.summary.total)}
						note={meta && `${number(meta.summary.joined_this_month)} joined this month`}
						noteColor={DESK.success}
					/>
					<StatTile
						label="Suspended patients"
						value={number(meta?.summary.suspended)}
						note={meta && `${meta.summary.suspended_this_week} suspended this week`}
						noteColor={DESK.danger}
						selected={onlySuspended}
						onClick={() => list.setFilter('status', onlySuspended ? '' : 'suspended')}
					/>
				</>
			}
			banner={
				<Box
					sx={{
						p: '12px 16px',
						borderRadius: '14px',
						bgcolor: DESK.primaryTint,
						border: '1px solid #CFE3E3',
						fontSize: 14,
					}}
				>
					<b>Verify the caller before sharing anything.</b> Ask for the registered phone number, then confirm
					their date of birth before you discuss bookings or reports.
				</Box>
			}
			list={list}
			rowKey={(row) => row.id}
			columns={columns}
			optionalColumns={[
				{ key: 'phone', label: 'Phone' },
				{ key: 'city', label: 'City' },
				{ key: 'bookings', label: 'Bookings' },
				{ key: 'active', label: 'Last active' },
			]}
			searchPlaceholder="Phone, name, email or booking ID"
			filters={[
				{
					key: 'city',
					label: 'City',
					options: [
						{ value: '', label: 'Any city' },
						...(meta?.cities ?? []).map((c) => ({ value: c, label: c })),
					],
				},
				{
					key: 'active',
					label: 'Last active',
					options: [
						{ value: '', label: 'Any time' },
						{ value: 'today', label: 'In the last day' },
						{ value: 'week', label: 'In the last 7 days' },
						{ value: 'month', label: 'In the last 30 days' },
						{ value: 'inactive', label: 'Not in 30 days' },
					],
				},
				{
					key: 'status',
					label: 'Status',
					options: [
						{ value: '', label: 'Any status' },
						{ value: 'active', label: 'Active' },
						{ value: 'suspended', label: 'Suspended' },
					],
				},
			]}
			sortNames={SORT_NAMES}
			defaultSort="active"
			emptyText="No patients match this search."
			onOpen={open}
		/>
	)
}
