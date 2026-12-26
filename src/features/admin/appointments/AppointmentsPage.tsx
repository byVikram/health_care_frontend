// src/features/admin/appointments/AppointmentsPage.tsx
//
// Every clinic visit and video consult with a doctor: today's figures, the list and one booking in a side panel.
import { Box, Tooltip } from '@mui/material'
import { useCallback, useEffect, useState, type MouseEvent } from 'react'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import StatTile from '../../../components/common/StatTile/StatTile'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import type { DataColumn } from '../../../components/common/Table/DataTable'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import AdminRescheduleDrawer from '../components/AdminRescheduleDrawer'
import { useAdminAppointmentActions } from '../hooks/useAdminAppointmentActions'
import PeopleList from '../shared/people/PeopleList'
import { clockText, dayText, rupees, shortId } from '../shared/people/peopleFormat'
import TodayBar from '../shared/TodayBar'
import { useAdminList, type AdminListQuery } from '../shared/useAdminList'
import { BUTTON } from '../verification/consoleStyles'
import { APPOINTMENT_STATUS, dateKey, doctorName, statusOf } from './appointmentFormat'
import AppointmentPanel from './AppointmentPanel'
import { getAppointmentStats, listAppointments } from './appointmentsService'
import CancelAppointmentDialog from './CancelAppointmentDialog'
import type { AdminAppointmentItem, AppointmentStats } from './types'

/** The Date filter's choices as a range of days. */
const range = (when: string) => {
	const day = (offset: number) => {
		const date = new Date()
		date.setDate(date.getDate() + offset)
		return dateKey(date)
	}
	if (when === 'today') return { date_from: day(0), date_to: day(0) }
	if (when === 'tomorrow') return { date_from: day(1), date_to: day(1) }
	if (when === 'next7') return { date_from: day(0), date_to: day(6) }
	if (when === 'past30') return { date_from: day(-29), date_to: day(0) }
	return {}
}

const fetchPage = ({ page, pageSize, q, filters }: AdminListQuery) =>
	listAppointments({
		page,
		page_size: pageSize,
		q,
		mode: filters.mode,
		status: filters.status,
		city: filters.city,
		show: filters.show,
		sort: filters.sort ?? 'when',
		order: filters.order ?? 'asc',
		...range(filters.when ?? ''),
	})

const two = (first: string, second: string) => (
	<Box sx={{ minWidth: 0 }}>
		<Box sx={{ fontWeight: 700, whiteSpace: 'nowrap' }}>{first}</Box>
		<Box sx={{ fontSize: 12, color: DESK.muted }}>{second}</Box>
	</Box>
)

const rowButton = (label: string, icon: string, onClick: () => void, danger = false) => (
	<Tooltip title={label}>
		<Box
			component="button"
			type="button"
			aria-label={label}
			onClick={(event: MouseEvent) => {
				event.stopPropagation()
				onClick()
			}}
			sx={{ ...BUTTON, width: 34, height: 34, ...(danger ? { color: DESK.danger } : {}) }}
		>
			<DeskIcon d={icon} size={16} />
		</Box>
	</Tooltip>
)

export default function AppointmentsPage() {
	const list = useAdminList<AdminAppointmentItem>(fetchPage)
	const [stats, setStats] = useState<AppointmentStats | null>(null)
	const [openId, setOpenId] = useState<string | null>(null)
	const [version, setVersion] = useState(0)
	const { reload } = list

	const changed = useCallback(() => {
		reload()
		setVersion((v) => v + 1)
	}, [reload])
	const actions = useAdminAppointmentActions(changed)

	useEffect(() => {
		let stale = false
		const load = async () => {
			try {
				const result = await getAppointmentStats()
				if (!stale) setStats(result)
			} catch {
				// the request layer has already said why; the list still works
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [version])

	const columns: DataColumn<AdminAppointmentItem>[] = [
		{
			key: 'booking',
			header: 'Booking',
			sortKey: 'booking',
			render: (row) => <b style={{ whiteSpace: 'nowrap', color: DESK.primary }}>{shortId(row.id)}</b>,
		},
		{
			key: 'patient',
			header: 'Patient',
			sortKey: 'patient',
			render: (row) =>
				two(
					row.holder_name ?? row.patient_name ?? '—',
					row.holder_name ? `For ${row.patient_name}` : (row.city ?? '')
				),
		},
		{
			key: 'doctor',
			header: 'Provider',
			sortKey: 'doctor',
			render: (row) => two(doctorName(row.doctor_name), row.doctor_speciality ?? ''),
		},
		{
			key: 'when',
			header: 'When',
			sortKey: 'when',
			render: (row) => two(dayText(row.appointment_date), clockText(row.start_time)),
		},
		{
			key: 'status',
			header: 'Status',
			sortKey: 'status',
			render: (row) => <StatusPill {...statusOf(row.status)} size="md" />,
		},
		{ key: 'fee', header: 'Fee', sortKey: 'fee', render: (row) => rupees(row.fees) },
		{
			key: 'actions',
			header: '',
			align: 'right',
			render: (row) => (
				<Box sx={{ display: 'inline-flex', gap: '6px' }}>
					{row.action?.can_reschedule &&
						rowButton('Reschedule', DESK_ICONS.calendar, () => void actions.handleOpenReschedule(row))}
					{row.action?.can_cancel &&
						rowButton('Cancel booking', DESK_ICONS.close, () => actions.handleRequestCancel(row), true)}
				</Box>
			),
		},
	]

	const today = stats?.today
	const pending = actions.apptPendingCancel

	return (
		<>
			<PeopleList
				title="Appointments"
				subtitle="Every clinic visit and video consult with a doctor. Ancillary visits and lab tests have their own pages."
				tiles={
					<>
						<StatTile
							label="Consults today"
							value={today?.total ?? '—'}
							note={today ? `${today.clinic} clinic · ${today.video} video` : undefined}
						/>
						<StatTile
							label="Needs attention"
							value={stats?.needs_attention ?? '—'}
							note="Late or no-show"
							noteColor={stats?.needs_attention ? DESK.danger : undefined}
							selected={list.filter('show') === 'attention'}
							onClick={() =>
								list.setFilter('show', list.filter('show') === 'attention' ? '' : 'attention')
							}
						/>
						<StatTile
							label="Cancelled this week"
							value={stats?.cancelled_week.total ?? '—'}
							note={stats ? `${stats.cancelled_week.by_doctor} by doctors` : undefined}
						/>
						<StatTile label="Completed this week" value={stats?.completed_week ?? '—'} note="Last 7 days" />
					</>
				}
				banner={<TodayBar counts={today ?? null} what="consults" />}
				list={list}
				rowKey={(row) => row.id}
				columns={columns}
				optionalColumns={[
					{ key: 'doctor', label: 'Provider' },
					{ key: 'fee', label: 'Fee' },
				]}
				searchPlaceholder="Booking ID, patient or provider"
				filters={[
					{
						key: 'mode',
						label: 'Type',
						options: [
							{ value: '', label: 'Any type' },
							{ value: 'clinic_visit', label: 'In-clinic' },
							{ value: 'video_call', label: 'Video' },
						],
					},
					{
						key: 'status',
						label: 'Status',
						options: [
							{ value: '', label: 'Any status' },
							...Object.entries(APPOINTMENT_STATUS).map(([value, s]) => ({ value, label: s.label })),
						],
					},
					{
						key: 'city',
						label: 'City',
						options: [
							{ value: '', label: 'Any city' },
							...(stats?.cities ?? []).map((city) => ({ value: city, label: city })),
						],
					},
					{
						key: 'when',
						label: 'Date',
						options: [
							{ value: '', label: 'Any date' },
							{ value: 'today', label: 'Today' },
							{ value: 'tomorrow', label: 'Tomorrow' },
							{ value: 'next7', label: 'Next 7 days' },
							{ value: 'past30', label: 'Past 30 days' },
						],
					},
				]}
				attention
				sortNames={{
					booking: ['booking ID, Z to A', 'booking ID, A to Z'],
					patient: ['patient, Z to A', 'patient, A to Z'],
					doctor: ['provider, Z to A', 'provider, A to Z'],
					when: ['When, latest first', 'When, soonest first'],
					status: ['status, Z to A', 'status, A to Z'],
					fee: ['fee, highest first', 'fee, lowest first'],
				}}
				defaultSort="when"
				defaultOrder="asc"
				emptyText="No appointments match."
				rowTint={(row) => (row.attention ? '#FFF8F6' : undefined)}
				onOpen={(row) => setOpenId(row.id)}
			/>

			<AppointmentPanel
				id={openId}
				version={version}
				onClose={() => setOpenId(null)}
				onReschedule={(row) => void actions.handleOpenReschedule(row)}
				onCancel={actions.handleRequestCancel}
			/>
			<CancelAppointmentDialog
				open={actions.cancelConfirmOpen}
				sub={
					pending
						? `${shortId(pending.id)} · ${doctorName(pending.doctor_name)} · ${dayText(pending.appointment_date)} ${clockText(pending.start_time)}`
						: undefined
				}
				onClose={actions.handleCloseCancelConfirm}
				onConfirm={(reason) => void actions.handleConfirmCancel(reason)}
			/>
			{/* over the booking panel when it was opened from there */}
			<AdminRescheduleDrawer {...actions} sx={{ top: 0, height: '100vh' }} />
		</>
	)
}
