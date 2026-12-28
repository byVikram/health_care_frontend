// src/features/admin/ancillary-visits/AncillaryVisitsPage.tsx
//
// Every nurse, physio and care attendant visit: today's figures, the list by visit, what needs someone to step in and one
// visit in a side panel.
import { Box } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { toast } from 'react-toastify'
import DateRangeFilter from '../../../components/common/FilterBar/DateRangeFilter'
import { rangeFrom, rangeParams } from '../../../components/common/FilterBar/dateRange'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import ReasonDialog from '../../../components/common/Modal/ReasonDialog'
import StatTile from '../../../components/common/StatTile/StatTile'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import type { DataColumn } from '../../../components/common/Table/DataTable'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import PeopleList from '../shared/people/PeopleList'
import { shortId } from '../shared/people/peopleFormat'
import TodayBar from '../shared/TodayBar'
import { useAdminList, type AdminListQuery } from '../shared/useAdminList'
import { BUTTON } from '../verification/consoleStyles'
import { cancelCareBooking, getEscalations, getVisitStats, listVisits } from './careVisitsService'
import Escalations from './Escalations'
import RescheduleVisitDialog from './RescheduleVisitDialog'
import type { Escalation, VisitDetail, VisitItem, VisitStats } from './types'
import { VISIT_STATE, visitTime } from './visitFormat'
import VisitPanel from './VisitPanel'

const CANCEL_REASONS = [
	'Patient asked to cancel',
	'No provider is available',
	'Booked by mistake or twice',
	'Problem in the app',
] as const

const fetchPage = ({ page, pageSize, q, filters }: AdminListQuery) => {
	const range = rangeFrom(filters, 'today')
	return listVisits({
		page,
		page_size: pageSize,
		q,
		specialty_id: filters.service,
		state: filters.state,
		date_from: range.from || undefined,
		date_to: range.to || undefined,
		sort: filters.sort ?? 'time',
		order: filters.order ?? 'asc',
	})
}

const under = { fontSize: 12, color: DESK.muted } as const

export default function AncillaryVisitsPage() {
	const list = useAdminList<VisitItem>(fetchPage)
	const [stats, setStats] = useState<VisitStats | null>(null)
	const [escalations, setEscalations] = useState<Escalation[]>([])
	const [openId, setOpenId] = useState<string | null>(null)
	const [version, setVersion] = useState(0)
	const [moving, setMoving] = useState<VisitDetail | null>(null)
	const [cancelling, setCancelling] = useState<VisitDetail | null>(null)
	const [busy, setBusy] = useState(false)
	const { reload } = list

	const changed = useCallback(() => {
		reload()
		setVersion((v) => v + 1)
	}, [reload])

	useEffect(() => {
		let stale = false
		const load = async () => {
			try {
				const [figures, urgent] = await Promise.all([getVisitStats(), getEscalations()])
				if (stale) return
				setStats(figures)
				setEscalations(urgent)
			} catch {
				// the request layer has already said why; the list still works
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [version])

	const cancel = async (reason: string) => {
		if (!cancelling) return
		setBusy(true)
		try {
			await cancelCareBooking(cancelling.request_id, reason)
			toast.success('The booking was cancelled.')
			setCancelling(null)
			changed()
		} catch {
			// the request layer has already shown the server's reason
		} finally {
			setBusy(false)
		}
	}

	const columns: DataColumn<VisitItem>[] = [
		{
			key: 'booking',
			header: 'Booking',
			sortKey: 'booking',
			render: (row) => (
				<b style={{ whiteSpace: 'nowrap', fontSize: 13, color: DESK.primary }}>{shortId(row.request_id)}</b>
			),
		},
		{
			key: 'service',
			header: 'Service',
			render: (row) => (
				<Box sx={{ minWidth: 110 }}>
					<div>{row.service}</div>
					<Box sx={under}>For {row.patient_name ?? '—'}</Box>
				</Box>
			),
		},
		{
			key: 'provider',
			header: 'Provider',
			render: (row) =>
				row.provider_name ?? (
					<Box component="span" sx={{ fontWeight: 700, color: DESK.warning }}>
						Not accepted yet
					</Box>
				),
		},
		{
			key: 'area',
			header: 'Area',
			render: (row) => (
				<Box
					title={row.area ?? undefined}
					sx={{
						width: 90,
						overflow: 'hidden',
						display: '-webkit-box',
						WebkitLineClamp: 2,
						WebkitBoxOrient: 'vertical',
					}}
				>
					{row.area ?? '—'}
				</Box>
			),
		},
		{
			key: 'time',
			header: 'Time',
			sortKey: 'time',
			render: (row) => {
				const { day, time, note } = visitTime(row)
				return (
					<Box sx={{ whiteSpace: 'nowrap', color: row.minutes_late === null ? undefined : DESK.danger }}>
						{day && <Box sx={under}>{day}</Box>}
						<div>{time}</div>
						{note && <Box sx={under}>{note}</Box>}
					</Box>
				)
			},
		},
		{
			key: 'status',
			header: 'Status',
			sortKey: 'status',
			render: (row) => <StatusPill {...VISIT_STATE[row.state]} size="md" />,
		},
		{
			key: 'actions',
			header: '',
			align: 'right',
			render: (row) => (
				<Box
					component="button"
					type="button"
					aria-label={`View visit ${shortId(row.request_id)}`}
					onClick={(event: React.MouseEvent) => {
						event.stopPropagation()
						setOpenId(row.visit_id)
					}}
					sx={{ ...BUTTON, width: 34, height: 34 }}
				>
					<DeskIcon d={DESK_ICONS.eye} size={16} />
				</Box>
			),
		},
	]

	const today = stats?.today
	const range = rangeFrom(
		{
			...(list.filter('period') ? { period: list.filter('period') } : {}),
			from: list.filter('from'),
			to: list.filter('to'),
		},
		'today'
	)

	return (
		<>
			<PeopleList
				title="Ancillary visits"
				subtitle="Every nurse, physio and care attendant visit. Providers accept nearby requests themselves; follow live visits and step in when something goes wrong."
				tiles={
					<>
						<StatTile
							label="Live visits"
							value={stats?.live.total ?? '—'}
							note={stats?.live.by_specialty.map((s) => `${s.count} ${s.label}`).join(' · ') || undefined}
						/>
						<StatTile
							label="Awaiting a provider"
							value={stats?.awaiting.total ?? '—'}
							note={
								stats && stats.awaiting.oldest_minutes !== null
									? `Oldest ${stats.awaiting.oldest_minutes} min`
									: undefined
							}
							noteColor={stats?.awaiting.total ? DESK.warning : undefined}
							selected={list.filter('state') === 'finding'}
							onClick={() => list.setFilter('state', list.filter('state') === 'finding' ? '' : 'finding')}
						/>
						<StatTile
							label="Scheduled today"
							value={today?.total ?? '—'}
							note={today ? `${today.upcoming} still to start` : undefined}
						/>
						<StatTile
							label="Escalations"
							value={stats?.escalations ?? '—'}
							note="Late, unaccepted or reported"
							noteColor={stats?.escalations ? DESK.danger : undefined}
						/>
					</>
				}
				banner={<TodayBar counts={today ?? null} what="home visits" />}
				headerActions={
					<DateRangeFilter
						value={range}
						forward
						onApply={(next) => list.setFilters(rangeParams(next, 'today'))}
					/>
				}
				side={<Escalations items={escalations} onOpen={setOpenId} />}
				list={list}
				rowKey={(row) => row.visit_id}
				columns={columns}
				optionalColumns={[
					{ key: 'provider', label: 'Provider' },
					{ key: 'area', label: 'Area' },
				]}
				searchPlaceholder="Booking ID, patient or provider"
				filters={[
					{
						key: 'service',
						label: 'Service',
						options: [
							{ value: '', label: 'Any service' },
							...(stats?.specialties ?? []).map((s) => ({ value: s.id, label: s.label })),
						],
					},
					{
						key: 'state',
						label: 'Status',
						options: [
							{ value: '', label: 'Any status' },
							...Object.entries(VISIT_STATE).map(([value, s]) => ({ value, label: s.label })),
						],
					},
				]}
				sortNames={{
					booking: ['booking ID, Z to A', 'booking ID, A to Z'],
					time: ['Time, latest first', 'Time, soonest first'],
					status: ['status, Z to A', 'status, A to Z'],
				}}
				defaultSort="time"
				defaultOrder="asc"
				emptyText="No visits match."
				rowTint={(row) => (row.state === 'late' ? '#FFF8F6' : undefined)}
				onOpen={(row) => setOpenId(row.visit_id)}
			/>

			<VisitPanel
				visitId={openId}
				version={version}
				onClose={() => setOpenId(null)}
				onReschedule={setMoving}
				onCancel={setCancelling}
			/>
			<RescheduleVisitDialog
				visit={moving}
				onClose={() => setMoving(null)}
				onDone={() => {
					setMoving(null)
					changed()
				}}
			/>
			<ReasonDialog
				open={!!cancelling}
				title="Cancel this booking"
				sub={cancelling ? `${shortId(cancelling.request_id)} · ${cancelling.service}` : undefined}
				reasons={CANCEL_REASONS}
				reasonRequired
				help={
					cancelling && cancelling.visit_count > 1
						? `All coming visits of this booking are cancelled (${cancelling.visit_count} in the booking). This can’t be undone.`
						: 'The patient and the provider are told. This can’t be undone.'
				}
				okLabel="Cancel it"
				cancelLabel="Keep as is"
				danger
				busy={busy}
				onClose={() => setCancelling(null)}
				onConfirm={(reason) => void cancel(reason)}
			/>
		</>
	)
}
