// The activity log: what admins did, when and to what. Super admin only. Entries cannot be changed or deleted.
import { Box } from '@mui/material'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import AvatarTile from '../../../components/common/Avatar/AvatarTile'
import DateRangeFilter from '../../../components/common/FilterBar/DateRangeFilter'
import { rangeFrom, rangeOf, rangeParams, rangeText } from '../../../components/common/FilterBar/dateRange'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import type { DataColumn } from '../../../components/common/Table/DataTable'
import UnderlineTabs from '../../../components/common/Tabs/UnderlineTabs'
import { DESK } from '../../../styles/deskTokens'
import type { OperationalLogItem } from '../adminService'
import { listAdmins } from '../admins/adminsService'
import { exportCsv } from '../shared/exportCsv'
import PeopleList from '../shared/people/PeopleList'
import { useAdminList, type AdminListQuery } from '../shared/useAdminList'
import { actionText, actorName, actorRoleName, detailText, targetPath, targetText, whenParts } from './activityFormat'
import { listActivity, listActivityActions } from './activityService'
import ChatbotSessionsTab from './ChatbotSessionsTab'
import PatientTrailTab from './PatientTrailTab'

type Tab = 'log' | 'trail' | 'chatbot'

const TABS: { value: Tab; label: string }[] = [
	{ value: 'log', label: 'Activity log' },
	{ value: 'trail', label: 'Patient audit trail' },
	{ value: 'chatbot', label: 'Chatbot sessions' },
]

const EXPORT_PAGE = 200
const EXPORT_PAGES = 25

/** The page's filters as the server's query. */
const query = (q: string, filters: Record<string, string>) => {
	const range = rangeFrom(filters, 'all')
	return {
		search: q || undefined,
		admin_user_id: filters.admin,
		action_is: filters.action,
		actor_role: filters.who,
		event_type: filters.kind,
		outcome: filters.result,
		date_from: range.from || undefined,
		date_to: range.to || undefined,
		order: filters.order === 'asc' ? 'asc' : 'desc',
	}
}

const initialsOf = (name: string) =>
	name
		.split(/\s+/)
		.map((part) => part[0])
		.join('')
		.slice(0, 2)
		.toUpperCase()

export default function ActivityLogPage() {
	const [params, setParams] = useSearchParams()
	const tab: Tab = TABS.find((t) => t.value === params.get('tab'))?.value ?? 'log'
	// the query of the list on screen, so that the export downloads the same rows
	const shown = useRef<ReturnType<typeof query> | null>(null)
	const fetchPage = useCallback(async ({ page, pageSize, q, filters }: AdminListQuery) => {
		shown.current = query(q, filters)
		return listActivity({ ...shown.current, page, page_size: pageSize })
	}, [])
	const list = useAdminList<OperationalLogItem>(fetchPage, 20)

	const [admins, setAdmins] = useState<{ value: string; label: string }[]>([])
	const [actions, setActions] = useState<{ value: string; label: string }[]>([])
	const [exporting, setExporting] = useState(false)

	useEffect(() => {
		const load = async () => {
			try {
				const [people, done] = await Promise.all([
					listAdmins({ page_size: 100, sort: 'name', order: 'asc' }),
					listActivityActions(),
				])
				setAdmins(people.items.map((a) => ({ value: a.public_id, label: a.name || a.email || a.public_id })))
				setActions(done)
			} catch {
				// the request layer has already said why: the two filters stay empty
			}
		}
		void load()
	}, [])

	const range = rangeFrom(Object.fromEntries(params), 'all')

	const download = async () => {
		if (!shown.current) return
		setExporting(true)
		try {
			const rows: OperationalLogItem[] = []
			let total = 0
			for (let page = 1; page <= EXPORT_PAGES; page++) {
				const result = await listActivity({ ...shown.current, page, page_size: EXPORT_PAGE })
				rows.push(...result.items)
				total = result.total
				if (rows.length >= total || !result.items.length) break
			}
			exportCsv(
				'activity-log',
				[
					{
						header: 'Time',
						value: (r) => (r.created_at ? new Date(r.created_at).toLocaleString('en-IN') : ''),
					},
					{ header: 'Admin', value: actorName },
					{ header: 'Role', value: actorRoleName },
					{ header: 'Action', value: actionText },
					{ header: 'Target', value: targetText },
					{ header: 'Details', value: detailText },
					{ header: 'IP address', value: (r) => r.ip_address },
				],
				rows
			)
			if (rows.length < total) toast.warning(`Only the first ${rows.length} of ${total} rows were exported.`)
		} catch {
			// the request layer has already said why
		} finally {
			setExporting(false)
		}
	}

	const columns: DataColumn<OperationalLogItem>[] = [
		{
			key: 'time',
			header: 'Time',
			sortKey: 'time',
			render: (row) => {
				if (!row.created_at) return '—'
				const { day, time } = whenParts(row.created_at)
				return (
					<Box sx={{ whiteSpace: 'nowrap' }}>
						<Box sx={{ fontWeight: 700 }}>{time}</Box>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>{day}</Box>
					</Box>
				)
			},
		},
		{
			key: 'admin',
			header: 'Admin',
			render: (row) => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
					<AvatarTile initials={initialsOf(actorName(row))} size={32} radius="round" />
					<Box>
						<Box sx={{ fontWeight: 800 }}>{actorName(row)}</Box>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>{actorRoleName(row)}</Box>
					</Box>
				</Box>
			),
		},
		{
			key: 'action',
			header: 'Action',
			render: (row) => (
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
					<StatusPill label={actionText(row)} bg={DESK.lineSoft} fg={DESK.ink} size="md" />
					{row.event_type === 'access' && (
						<StatusPill label="Viewed" bg={DESK.infoSoft} fg={DESK.info} size="md" />
					)}
					{row.outcome === 'denied' && (
						<StatusPill label="Refused" bg={DESK.dangerSoft} fg={DESK.danger} size="md" />
					)}
				</Box>
			),
		},
		{
			key: 'target',
			header: 'Target',
			render: (row) => {
				const path = targetPath(row)
				return (
					<Box>
						<Box sx={{ fontWeight: 700 }}>{targetText(row)}</Box>
						{path && (
							<Box component={Link} to={path} sx={{ fontSize: 12, fontWeight: 700, color: DESK.primary }}>
								Open record
							</Box>
						)}
					</Box>
				)
			},
		},
		{
			key: 'details',
			header: 'Details',
			render: (row) => (
				<Box sx={{ maxWidth: 320, overflowWrap: 'anywhere', color: DESK.inkSoft }}>
					{detailText(row) || '—'}
				</Box>
			),
		},
		{ key: 'ip', header: 'IP address', render: (row) => row.ip_address || '—' },
	]

	return (
		<PeopleList
			title="Admin activity log"
			subtitle="What admins did, and when. Entries can’t be edited or deleted."
			tabs={
				<UnderlineTabs
					accent
					ariaLabel="Activity log"
					value={tab}
					options={TABS}
					onChange={(value) => setParams(value === 'log' ? {} : { tab: value }, { replace: true })}
				/>
			}
			content={tab === 'trail' ? <PatientTrailTab /> : tab === 'chatbot' ? <ChatbotSessionsTab /> : undefined}
			list={list}
			rowKey={(row) => String(row.id)}
			columns={columns}
			optionalColumns={[
				{ key: 'details', label: 'Details' },
				{ key: 'ip', label: 'IP address' },
			]}
			searchPlaceholder="Search admin, person or booking ID"
			filters={[
				{ key: 'admin', label: 'Admin', options: [{ value: '', label: 'All admins' }, ...admins] },
				{ key: 'action', label: 'Action', options: [{ value: '', label: 'Any action' }, ...actions] },
				{
					key: 'who',
					label: 'Who',
					options: [
						{ value: '', label: 'Admins only' },
						{ value: 'all', label: 'Everyone' },
						{ value: 'patient', label: 'Patients' },
						{ value: 'doctor', label: 'Doctors' },
						{ value: 'provider', label: 'Home-care providers' },
						{ value: 'system', label: 'System' },
					],
				},
				{
					key: 'kind',
					label: 'Kind',
					options: [
						{ value: '', label: 'Changes' },
						{ value: 'access', label: 'Record views' },
						{ value: 'all', label: 'Changes and views' },
					],
				},
				{
					key: 'result',
					label: 'Result',
					options: [
						{ value: '', label: 'Any result' },
						{ value: 'denied', label: 'Refused only' },
					],
				},
			]}
			date={{
				control: (
					<DateRangeFilter value={range} onApply={(next) => list.setFilters(rangeParams(next, 'all'))} />
				),
				chip: range.preset === 'all' ? null : `Date: ${rangeText(range)}`,
				clear: rangeParams(rangeOf('all'), 'all'),
			}}
			sortNames={{ time: ['newest first', 'oldest first'] }}
			defaultSort="time"
			onExport={() => void download()}
			exporting={exporting}
			emptyText="Nothing matches."
		/>
	)
}
