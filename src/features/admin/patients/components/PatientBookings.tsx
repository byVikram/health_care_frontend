// src/features/admin/patients/components/PatientBookings.tsx
//
// The patient's own bookings list (theirs and their family's): doctor appointments, home visits, lab tests and medicine
// orders. A doctor appointment can be rescheduled or cancelled here with the console's existing actions; a home visit
// opens in Ancillary visits.
import { Box } from '@mui/material'
import { useCallback, useEffect, useState, type MouseEvent } from 'react'
import { Link } from 'react-router-dom'
import { toast } from 'react-toastify'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import DeskDialog from '../../../../components/common/Modal/DeskDialog'
import StatusPill from '../../../../components/common/StatusPill/StatusPill'
import DataTable, { type DataColumn } from '../../../../components/common/Table/DataTable'
import { ROUTES } from '../../../../constants/routes'
import { DESK, DESK_ICONS, type DeskTone } from '../../../../styles/deskTokens'
import type { BookingItem, BookingsPage } from '../../../bookings/bookingsTypes'
import { listAdminAppointments, type AdminAppointmentItem } from '../../adminService'
import AdminRescheduleDrawer from '../../components/AdminRescheduleDrawer'
import { useAdminAppointmentActions } from '../../hooks/useAdminAppointmentActions'
import { shortId } from '../../shared/people/peopleFormat'
import { RAISED, TwoColumns } from '../../shared/people/RecordParts'
import { BUTTON, CAPS, CARD } from '../../verification/consoleStyles'
import { getPatientBookings } from '../patientsService'

/** The admin's copy of the list also names who took each home visit. */
type Booking = BookingItem & { provider_name?: string | null }

/** "Doctor · Video", "Nursing Care · Home visit", "Lab test · Home sample". */
const kindText = (item: Booking) => {
	if (item.category === 'doctor') return `Doctor · ${item.where_type === 'video' ? 'Video' : 'In-clinic'}`
	if (item.category === 'ancillary') return [item.service?.label, 'Home visit'].filter(Boolean).join(' · ')
	if (item.category === 'lab') return item.where_type === 'home' ? 'Lab test · Home sample' : 'Lab test'
	return 'Medicine order'
}

/** Who is doing it, with a line under the name. A doctor booking's title is the doctor; the others' is the service. */
const providerOf = (item: Booking): { name: string | null; note?: string | null } => {
	if (item.category === 'doctor') {
		const parts = (item.subtitle ?? '').split(' · ')
		return { name: item.title, note: parts.length > 1 ? parts[0] : null }
	}
	if (item.category === 'ancillary') {
		return item.provider_name
			? { name: item.provider_name, note: item.service?.label }
			: { name: null, note: 'Nobody has accepted yet' }
	}
	if (item.category === 'lab') return { name: item.subtitle?.split(' · ')[0] ?? null }
	return { name: null }
}

const serviceOf = (item: Booking) => (item.category === 'doctor' ? 'Consultation' : item.title)

const VIEWS = [
	{ value: 'upcoming', label: 'Upcoming' },
	{ value: 'past', label: 'Past & cancelled' },
	{ value: 'all', label: 'All' },
] as const

type View = (typeof VIEWS)[number]['value']

const CHANGEABLE = ['pending', 'confirmed', 'rescheduled']

const canChange = (item: BookingItem) => item.category === 'doctor' && CHANGEABLE.includes(item.status_key ?? '')

export default function PatientBookings({ patientId, name }: { patientId: string; name: string }) {
	const [view, setView] = useState<View>('upcoming')
	const [page, setPage] = useState(1)
	const [pageSize, setPageSize] = useState(10)
	const [data, setData] = useState<BookingsPage | null>(null)
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)
	const [version, setVersion] = useState(0)
	const [selected, setSelected] = useState<Booking | null>(null)

	const changed = useCallback(() => {
		setSelected(null)
		setVersion((v) => v + 1)
	}, [])
	const actions = useAdminAppointmentActions(changed)

	useEffect(() => {
		let stale = false
		const load = async () => {
			setLoading(true)
			setError(null)
			try {
				const result = await getPatientBookings(patientId, {
					when: view === 'all' ? undefined : view,
					page,
					limit: pageSize,
				})
				if (!stale) setData(result)
			} catch (err: unknown) {
				if (stale) return
				setData(null)
				setError(err instanceof Error ? err.message : 'Could not load the bookings')
			} finally {
				if (!stale) setLoading(false)
			}
		}
		void load()
		return () => {
			stale = true
		}
	}, [patientId, view, page, pageSize, version])

	/** The console's own record of an appointment (who the doctor is, which clinic), which its actions work on. */
	const act = async (item: BookingItem, what: 'reschedule' | 'cancel') => {
		let row: AdminAppointmentItem | undefined
		try {
			const res = await listAdminAppointments({ patientId: item.patient?.public_id ?? patientId, pageSize: 100 })
			row = res.data.items.find((appointment) => (appointment.id || appointment.public_id) === item.id)
		} catch {
			return // the request layer has already said why
		}
		if (!row) {
			toast.info('Open this one from the Appointments page.')
			return
		}
		if (what === 'cancel') {
			actions.handleRequestCancel(row)
		} else {
			actions.setAppointmentType(item.where_type === 'video' ? 'video' : 'clinic')
			await actions.handleOpenReschedule(row)
		}
	}

	const actionButton = (item: BookingItem, what: 'reschedule' | 'cancel') => (
		<Box
			component="button"
			type="button"
			aria-label={`${what === 'cancel' ? 'Cancel' : 'Reschedule'} ${item.title}`}
			title={what === 'cancel' ? 'Cancel' : 'Reschedule'}
			onClick={(event: MouseEvent) => {
				event.stopPropagation()
				void act(item, what)
			}}
			sx={{
				...BUTTON,
				width: 34,
				height: 34,
				p: 0,
				color: what === 'cancel' ? DESK.danger : DESK.primary,
				borderColor: what === 'cancel' ? DESK.dangerLine : DESK.lineStrong,
			}}
		>
			<DeskIcon d={what === 'cancel' ? DESK_ICONS.close : DESK_ICONS.calendar} size={16} />
		</Box>
	)

	const columns: DataColumn<Booking>[] = [
		{
			key: 'booking',
			header: 'Booking',
			render: (item) => (
				<>
					<Box title={item.id} sx={{ fontWeight: 700, color: DESK.primary, whiteSpace: 'nowrap' }}>
						{shortId(item.id)}
					</Box>
					<Box sx={{ fontSize: 12, color: DESK.muted }}>{kindText(item)}</Box>
				</>
			),
		},
		{
			key: 'service',
			header: 'Service',
			render: (item) => (
				<>
					<Box sx={{ fontWeight: 600 }}>{serviceOf(item)}</Box>
					<Box sx={{ fontSize: 12, color: DESK.muted }}>For {item.patient?.name ?? name}</Box>
				</>
			),
		},
		{
			key: 'provider',
			header: 'Provider',
			render: (item) => {
				const provider = providerOf(item)
				return (
					<>
						<Box sx={{ fontWeight: 600, color: provider.name ? DESK.ink : DESK.muted }}>
							{provider.name ?? '—'}
						</Box>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>{provider.note}</Box>
					</>
				)
			},
		},
		{ key: 'when', header: 'When', render: (item) => item.time_label || '—' },
		{
			key: 'status',
			header: 'Status',
			render: (item) => <StatusPill size="md" tone={item.status.tone as DeskTone} label={item.status.label} />,
		},
		{
			key: 'actions',
			header: '',
			width: 96,
			render: (item) =>
				canChange(item) && (
					<Box sx={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
						{actionButton(item, 'reschedule')}
						{actionButton(item, 'cancel')}
					</Box>
				),
		},
	]

	const table = (
		<DataTable
			columns={columns}
			rows={data?.items ?? []}
			rowKey={(item) => item.id}
			loading={loading}
			error={error}
			emptyText={view === 'upcoming' ? 'Nothing coming up.' : 'No bookings here.'}
			onRowClick={setSelected}
			isSelected={(item) => item.id === selected?.id}
			pagination={{
				page,
				pageSize,
				total: data?.total ?? 0,
				onPageChange: setPage,
				onPageSizeChange: (size) => {
					setPageSize(size)
					setPage(1)
				},
			}}
			toolbar={
				<Box sx={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '6px' }}>
					{VIEWS.map((option) => {
						const on = view === option.value
						return (
							<Box
								key={option.value}
								component="button"
								type="button"
								aria-pressed={on}
								onClick={() => {
									setView(option.value)
									setPage(1)
									setSelected(null)
								}}
								sx={{
									...BUTTON,
									height: 36,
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
					<Box sx={{ flexGrow: 1 }} />
					<Box sx={{ fontSize: 13, color: DESK.muted }}>Click a booking to see details and actions</Box>
				</Box>
			}
		/>
	)

	const facts = selected
		? [
				{ label: 'Booking ID', value: selected.id },
				{ label: 'Provider', value: providerOf(selected).name },
				{ label: 'For', value: selected.patient?.name ?? name },
				{ label: 'When', value: selected.time_label },
				{ label: 'Where', value: selected.where },
			].filter((fact) => fact.value)
		: []

	const panel = selected && (
		<Box
			component="aside"
			aria-label="Booking details"
			sx={{ ...CARD, boxShadow: RAISED, p: '18px', display: 'flex', flexDirection: 'column', gap: '12px' }}
		>
			<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '8px' }}>
				<Box sx={{ ...CAPS, textTransform: 'uppercase' }}>{kindText(selected)}</Box>
				<Box
					component="button"
					type="button"
					aria-label="Close details"
					onClick={() => setSelected(null)}
					sx={{ ...BUTTON, width: 30, height: 30, p: 0 }}
				>
					<DeskIcon d={DESK_ICONS.close} size={14} />
				</Box>
			</Box>
			<Box sx={{ fontSize: 16, fontWeight: 800 }}>{serviceOf(selected)}</Box>
			<Box>
				<StatusPill size="md" tone={selected.status.tone as DeskTone} label={selected.status.label} />
			</Box>
			{facts.map((fact) => (
				<Box key={fact.label}>
					<Box sx={{ fontSize: 12, color: DESK.muted }}>{fact.label}</Box>
					<Box sx={{ fontSize: 14, fontWeight: 600, overflowWrap: 'anywhere' }}>{fact.value}</Box>
				</Box>
			))}
			{canChange(selected) && (
				<>
					<Box sx={CAPS}>ACTIONS</Box>
					<Box
						component="button"
						type="button"
						onClick={() => void act(selected, 'reschedule')}
						sx={{ ...BUTTON, height: 38, fontSize: 14, fontWeight: 800 }}
					>
						Reschedule
					</Box>
					<Box
						component="button"
						type="button"
						onClick={() => void act(selected, 'cancel')}
						sx={{
							...BUTTON,
							height: 38,
							fontSize: 14,
							fontWeight: 800,
							color: DESK.danger,
							borderColor: DESK.dangerLine,
						}}
					>
						Cancel appointment
					</Box>
				</>
			)}
			{selected.category === 'ancillary' && (
				<Box
					component={Link}
					to={`${ROUTES.ADMIN.ANCILLARY}/${selected.id}`}
					sx={{
						...BUTTON,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						height: 38,
						fontSize: 14,
						fontWeight: 800,
						textDecoration: 'none',
					}}
				>
					Open in Ancillary visits
				</Box>
			)}
		</Box>
	)

	return (
		<>
			{panel ? <TwoColumns side={panel}>{table}</TwoColumns> : table}

			<DeskDialog
				open={actions.cancelConfirmOpen}
				title="Cancel this appointment?"
				body="The patient and the doctor are told. This can’t be undone."
				okLabel="Cancel it"
				cancelLabel="Keep it"
				danger
				onClose={actions.handleCloseCancelConfirm}
				onOk={() => void actions.handleConfirmCancel()}
			/>
			<AdminRescheduleDrawer {...actions} />
		</>
	)
}
