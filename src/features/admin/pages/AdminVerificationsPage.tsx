// src/features/admin/pages/AdminVerificationsPage.tsx
//
// The verification queue: who is waiting to be approved. A super admin assigns applications to officers; an officer picks
// up the unassigned ones and works on their own. The server pages, filters and sorts.
import { Box, Checkbox, Menu, MenuItem } from '@mui/material'
import { useCallback, useEffect, useState, type MouseEvent } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import AvatarTile from '../../../components/common/Avatar/AvatarTile'
import DeskButton from '../../../components/common/Button/DeskButton'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import FilterBar from '../../../components/common/FilterBar/FilterBar'
import FilterSelect from '../../../components/common/FilterBar/FilterSelect'
import StatTile from '../../../components/common/StatTile/StatTile'
import DataTable, { type DataColumn } from '../../../components/common/Table/DataTable'
import UnderlineTabs from '../../../components/common/Tabs/UnderlineTabs'
import { USER_ROLES } from '../../../constants/constants'
import { ROUTES } from '../../../constants/routes'
import { useAuth } from '../../../hooks/useAuth'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { assignDoctorsToSubadmin, assignProvidersToSubadmin } from '../adminService'
import { exportCsv } from '../shared/exportCsv'
import { useAdminList, type AdminListQuery } from '../shared/useAdminList'
import { BUTTON, CARD } from '../verification/consoleStyles'
import { APPLICATION_STATUS, initialsOf, waitingText } from '../verification/verificationFormat'
import {
	claimApplication,
	getOfficers,
	getVerificationQueue,
	getVerificationSummary,
	unassignApplications,
	type ApplicantType,
	type Officer,
	type QueuePage,
	type QueueRow,
	type VerificationSummary,
} from '../verification/verificationService'

const STATUS_OPTIONS = [
	{ value: '', label: 'Any status' },
	{ value: 'pending', label: 'Pending' },
	{ value: 'in_review', label: 'In review' },
	{ value: 'changes_requested', label: 'Changes requested' },
	{ value: 'rejected', label: 'Rejected' },
]

/** How each sort reads: highest first, lowest first. */
const SORT_NAMES: Record<string, [string, string]> = {
	waiting: ['Waiting, longest first', 'Waiting, shortest first'],
	applicant: ['Applicant, Z to A', 'Applicant, A to Z'],
	role: ['Role, Z to A', 'Role, A to Z'],
	documents: ['Documents, most verified first', 'Documents, fewest verified first'],
	status: ['Status, Z to A', 'Status, A to Z'],
	assigned: ['Assigned to, Z to A', 'Assigned to, A to Z'],
}

/** Columns the chooser can hide. */
const OPTIONAL_COLUMNS = [
	{ key: 'role', label: 'Role' },
	{ key: 'registration', label: 'Registration' },
	{ key: 'documents', label: 'Documents' },
	{ key: 'assigned', label: 'Assigned to' },
]

/** A tick box as the design draws it (teal when on, a dash when only some are). */
function Tick({
	on,
	some = false,
	label,
	onToggle,
}: {
	on: boolean
	some?: boolean
	label: string
	onToggle: () => void
}) {
	const filled = on || some
	return (
		<Box
			component="button"
			type="button"
			role="checkbox"
			aria-checked={some ? 'mixed' : on}
			aria-label={label}
			onClick={(event: MouseEvent) => {
				event.stopPropagation()
				onToggle()
			}}
			sx={{
				width: 20,
				height: 20,
				p: 0,
				flexShrink: 0,
				borderRadius: '6px',
				border: `1px solid ${filled ? DESK.primary : DESK.faint}`,
				bgcolor: filled ? DESK.primary : DESK.raised,
				color: DESK.raised,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
				cursor: 'pointer',
			}}
		>
			{filled && <DeskIcon d={on ? DESK_ICONS.check : 'M6 12h12'} size={13} strokeWidth={3} />}
		</Box>
	)
}

/** The round initials of an officer or applicant. */
const initials = (name: string, size: number, text: string = initialsOf(name)) => (
	<AvatarTile initials={text} size={size} radius="round" bg={DESK.primarySoft} ink={DESK.primary} />
)

const PILL = {
	...BUTTON,
	height: 34,
	borderRadius: '999px',
	p: '0 8px 0 4px',
	gap: '6px',
	fontSize: 13,
	fontWeight: 700,
}

const tabType = (tab: string): ApplicantType => (tab === 'ancillary' || tab === 'icu' ? tab : 'doctor')

const queueParams = (type: ApplicantType, q: string, filters: Record<string, string>) => ({
	type,
	q: q || undefined,
	status: filters.status,
	speciality: filters.speciality,
	assigned: filters.assigned,
	overdue: filters.overdue ? true : undefined,
	sort: filters.sort,
	order: filters.order,
})

export default function AdminVerificationsPage() {
	const navigate = useNavigate()
	const location = useLocation()
	const { role } = useAuth()
	const isSuper = role === USER_ROLES.SUPER_ADMIN

	const [meta, setMeta] = useState<Pick<QueuePage, 'quick' | 'tabs' | 'specialities'>>({
		quick: { all: 0, mine: 0, unassigned: 0 },
		tabs: { doctor: 0, ancillary: 0, icu: 0 },
		specialities: [],
	})
	const [summary, setSummary] = useState<VerificationSummary | null>(null)
	const [officers, setOfficers] = useState<Officer[]>([])
	const [selected, setSelected] = useState<string[]>([])
	const [hidden, setHidden] = useState<string[]>([])
	const [columnsAnchor, setColumnsAnchor] = useState<HTMLElement | null>(null)
	const [assign, setAssign] = useState<{ anchor: HTMLElement; ids: string[]; assigned: boolean } | null>(null)
	const [busy, setBusy] = useState(false)

	const fetchPage = useCallback(async ({ page, pageSize, q, filters }: AdminListQuery) => {
		const data = await getVerificationQueue({
			...queueParams(tabType(filters.tab), q, filters),
			page,
			page_size: pageSize,
		})
		setMeta({ quick: data.quick, tabs: data.tabs, specialities: data.specialities })
		setSelected([])
		return data
	}, [])
	const list = useAdminList<QueueRow>(fetchPage)
	const type = tabType(list.filter('tab'))
	const sortKey = list.filter('sort') || 'waiting'
	const order = list.filter('order') === 'asc' ? 'asc' : 'desc'

	const loadSummary = useCallback(async () => {
		try {
			setSummary(await getVerificationSummary())
		} catch {
			// the request layer has already said why; the tiles stay as they were
		}
	}, [])
	const loadOfficers = useCallback(async () => {
		if (!isSuper) return
		try {
			setOfficers(await getOfficers())
		} catch {
			// as above: the assign menu says there are no officers
		}
	}, [isSuper])

	useEffect(() => {
		void loadSummary()
		void loadOfficers()
	}, [loadSummary, loadOfficers])

	/** Runs an action on applications, then loads the list and counts again. */
	const run = async (action: () => Promise<unknown>, done: string) => {
		setBusy(true)
		try {
			await action()
			toast.success(done)
		} catch {
			// the request layer shows the server's message (for example: somebody else picked it up first)
		} finally {
			setBusy(false)
			list.reload()
			void loadSummary()
			void loadOfficers()
		}
	}

	const assignTo = (officer: Officer, ids: string[]) =>
		run(
			() =>
				type === 'doctor'
					? assignDoctorsToSubadmin(ids, officer.id)
					: assignProvidersToSubadmin(ids, officer.id, type),
			`Assigned to ${officer.name}`
		)

	const open = (row: QueueRow) => {
		if (!isSuper && !row.assigned_to) {
			toast.info('Pick up the application to open it.')
			return
		}
		navigate(`${ROUTES.ADMIN.VERIFICATIONS}/${row.type}/${row.id}`, { state: { queue: location.search } })
	}

	const exportList = async () => {
		setBusy(true)
		try {
			const filters = Object.fromEntries(new URLSearchParams(location.search))
			const data = await getVerificationQueue({
				...queueParams(type, list.q, filters),
				page: 1,
				page_size: 1000,
			})
			exportCsv(
				`verification-${type}`,
				[
					{ header: 'Applicant', value: (row) => row.name },
					{ header: 'Role', value: (row) => row.role },
					{ header: 'Speciality', value: (row) => row.speciality },
					{ header: 'Registration number', value: (row) => row.registration_number },
					{ header: 'City', value: (row) => row.city },
					{ header: 'Waiting (hours)', value: (row) => row.waiting_hours },
					{
						header: 'Documents verified',
						value: (row) => `${row.documents_verified} of ${row.documents_total}`,
					},
					{ header: 'Status', value: (row) => APPLICATION_STATUS[row.status].label },
					{ header: 'Assigned to', value: (row) => row.assigned_to?.name },
				],
				data.items
			)
		} catch {
			// the request layer has already said why
		} finally {
			setBusy(false)
		}
	}

	const toggle = (id: string) =>
		setSelected((current) => (current.includes(id) ? current.filter((x) => x !== id) : [...current, id]))
	const allSelected = list.rows.length > 0 && list.rows.every((row) => selected.includes(row.id))
	const picked = list.rows.filter((row) => selected.includes(row.id))
	const pickedUnassigned = picked.filter((row) => !row.assigned_to).length
	const pickedOldest = Math.max(0, ...picked.map((row) => row.waiting_hours))

	const openAssign = (event: MouseEvent<HTMLElement>, ids: string[], assigned: boolean) => {
		event.stopPropagation()
		setAssign({ anchor: event.currentTarget, ids, assigned })
	}

	const columns: DataColumn<QueueRow>[] = [
		...(isSuper
			? [
					{
						key: 'select',
						width: 48,
						header: (
							<Tick
								on={allSelected}
								some={!allSelected && selected.length > 0}
								label="Select every application on this page"
								onToggle={() => setSelected(allSelected ? [] : list.rows.map((row) => row.id))}
							/>
						),
						render: (row: QueueRow) => (
							<Tick
								on={selected.includes(row.id)}
								label={`Select ${row.name}`}
								onToggle={() => toggle(row.id)}
							/>
						),
					},
				]
			: []),
		{
			key: 'applicant',
			header: 'Applicant',
			sortKey: 'applicant',
			render: (row) => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', py: '8px' }}>
					{initials(row.name, 32)}
					<Box sx={{ fontWeight: 700, color: DESK.primary, whiteSpace: 'nowrap' }}>{row.name}</Box>
				</Box>
			),
		},
		{
			key: 'role',
			header: 'Role',
			sortKey: 'role',
			render: (row) => (
				<>
					<Box sx={{ fontWeight: 600 }}>{row.role}</Box>
					{row.speciality && <Box sx={{ fontSize: 12, color: DESK.muted }}>{row.speciality}</Box>}
				</>
			),
		},
		{
			key: 'registration',
			header: 'Registration',
			render: (row) => (
				<Box sx={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{row.registration_number || '—'}</Box>
			),
		},
		{
			key: 'waiting',
			header: 'Waiting',
			sortKey: 'waiting',
			render: (row) => (
				<Box
					component="span"
					sx={{
						whiteSpace: 'nowrap',
						color: row.waiting_hours >= 36 ? DESK.danger : undefined,
						fontWeight: 700,
					}}
				>
					{waitingText(row.waiting_hours)}
				</Box>
			),
		},
		{
			key: 'documents',
			header: 'Documents',
			sortKey: 'documents',
			render: (row) => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', whiteSpace: 'nowrap' }}>
					<Box sx={{ width: 56, height: 6, borderRadius: '999px', bgcolor: '#E3EAEB', overflow: 'hidden' }}>
						<Box
							sx={{
								height: '100%',
								width: `${row.documents_total ? (row.documents_verified / row.documents_total) * 100 : 0}%`,
								bgcolor: row.documents_verified < row.documents_total ? '#B4532A' : DESK.primary,
							}}
						/>
					</Box>
					<Box component="span" sx={{ fontSize: 13, fontWeight: 700 }}>
						{row.documents_verified} / {row.documents_total}
					</Box>
				</Box>
			),
		},
		{
			key: 'status',
			header: 'Status',
			sortKey: 'status',
			render: (row) => (
				<Box
					component="span"
					sx={{
						display: 'inline-flex',
						alignItems: 'center',
						height: 24,
						px: '8px',
						borderRadius: '8px',
						fontSize: 12,
						fontWeight: 700,
						whiteSpace: 'nowrap',
						bgcolor: APPLICATION_STATUS[row.status].bg,
						color: APPLICATION_STATUS[row.status].fg,
					}}
				>
					{APPLICATION_STATUS[row.status].label}
				</Box>
			),
		},
		{
			key: 'assigned',
			header: 'Assigned to',
			sortKey: 'assigned',
			render: (row) => {
				if (isSuper) {
					const officer = row.assigned_to
					return (
						<Box
							component="button"
							type="button"
							disabled={busy}
							aria-haspopup="menu"
							onClick={(event: MouseEvent<HTMLElement>) => openAssign(event, [row.id], !!officer)}
							sx={{
								...PILL,
								...(officer ? {} : { bgcolor: '#FDF8EE', borderColor: '#E6D3A8', color: DESK.warning }),
							}}
						>
							{officer ? (
								initials(officer.name, 26)
							) : (
								<AvatarTile initials="?" size={26} radius="round" bg="#FDF1DC" ink={DESK.warning} />
							)}
							{officer?.name ?? 'Unassigned'}
							<DeskIcon d={DESK_ICONS.chevronDown} size={14} />
						</Box>
					)
				}
				if (row.assigned_to) {
					return (
						<Box component="span" sx={{ ...PILL, cursor: 'inherit', pr: '12px' }}>
							{initials(row.assigned_to.name, 26)}
							You
						</Box>
					)
				}
				return (
					<DeskButton
						label="Pick up"
						kind="primary"
						size="sm"
						fullWidth={false}
						disabled={busy}
						onClick={(event) => {
							event.stopPropagation()
							void run(() => claimApplication(row.type, row.id), 'Picked up')
						}}
					/>
				)
			},
		},
		{
			key: 'open',
			width: 62,
			header: '',
			render: (row) => (
				<Box
					component="button"
					type="button"
					aria-label={`Open ${row.name}`}
					onClick={(event: MouseEvent) => {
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

	const assigned = list.filter('assigned') || 'all'
	const chips = [
		list.q && { label: `Search: ${list.q}`, clear: () => list.setSearch('') },
		list.filter('speciality') && {
			label: list.filter('speciality'),
			clear: () => list.setFilter('speciality', ''),
		},
		list.filter('status') && {
			label: STATUS_OPTIONS.find((o) => o.value === list.filter('status'))?.label ?? list.filter('status'),
			clear: () => list.setFilter('status', ''),
		},
		list.filter('overdue') && { label: 'Waiting over 36 hrs', clear: () => list.setFilter('overdue', '') },
	].filter((chip): chip is { label: string; clear: () => void } => !!chip)

	const speciality = type === 'doctor' ? 'Speciality' : type === 'icu' ? 'Hospital type' : 'Service'

	const busiest = Math.max(1, ...officers.map((officer) => officer.open))
	const toolButton = { ...BUTTON, height: 40, px: '14px', fontSize: 14, fontWeight: 700 }
	const quick = [
		isSuper ? { value: 'all', label: 'All' } : { value: 'mine', label: 'Assigned to me' },
		{ value: 'unassigned', label: 'Unassigned' },
	]

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', color: DESK.ink }}>
			<Box>
				<Box component="h1" sx={{ m: 0, fontSize: 26, fontWeight: 800 }}>
					Verification queue
				</Box>
				<Box sx={{ fontSize: 14, color: DESK.muted }}>
					{isSuper
						? 'Assign applications to sub-admins and track them until a provider goes live.'
						: 'Pick up applications and check them until a provider goes live.'}
				</Box>
			</Box>

			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
				<StatTile
					label="Pending review"
					value={summary?.pending.total ?? '—'}
					note={summary && `${summary.pending.doctor} doctors · ${summary.pending.ancillary} ancillary · ${summary.pending.icu} ICU`}
				/>
				<StatTile
					label="Unassigned"
					value={summary?.unassigned.total ?? '—'}
					note={summary && `Oldest waiting ${waitingText(summary.unassigned.oldest_waiting_hours)}`}
					noteColor={summary?.unassigned.total ? DESK.warning : undefined}
					selected={assigned === 'unassigned'}
					onClick={() => list.setFilter('assigned', assigned === 'unassigned' ? '' : 'unassigned')}
				/>
				<StatTile
					label="Waiting over 36 hrs"
					value={summary?.overdue.total ?? '—'}
					note="Longest waiting first"
					noteColor={summary?.overdue.total ? DESK.danger : undefined}
					selected={!!list.filter('overdue')}
					onClick={() => list.setFilters({ overdue: list.filter('overdue') ? '' : '1', sort: '', order: '' })}
				/>
				<StatTile
					label="Approved this week"
					value={summary?.approved_this_week ?? '—'}
					note={summary && `${summary.rejected_this_week} rejected`}
					noteColor={DESK.success}
				/>
			</Box>

			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
				<Box
					sx={{
						display: 'flex',
						flexWrap: 'wrap',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: '10px',
						borderBottom: '1px solid #E3EAEB',
						'& [role="tablist"]': { borderBottom: 0 },
					}}
				>
					<UnderlineTabs
						accent
						ariaLabel="Kind of applicant"
						value={type}
						options={[
							{ value: 'doctor', label: 'Doctors' },
							{ value: 'ancillary', label: 'Ancillary providers' },
							{ value: 'icu', label: 'ICU hospitals' },
						]}
						onChange={(tab) => list.setFilters({ tab, speciality: '' })}
					/>
					<Box
						role="group"
						aria-label="Assignment"
						sx={{ display: 'flex', alignItems: 'center', gap: '6px', pb: '4px' }}
					>
						<Box component="span" sx={{ fontSize: 13, fontWeight: 600, color: DESK.muted, mr: '6px' }}>
							Show
						</Box>
						{quick.map((option) => {
							const on = assigned === option.value
							return (
								<Box
									key={option.value}
									component="button"
									type="button"
									aria-pressed={on}
									onClick={() =>
										list.setFilter('assigned', on || option.value === 'all' ? '' : option.value)
									}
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
				</Box>

				<DataTable
					columns={columns.filter((column) => !hidden.includes(column.key))}
					rows={list.rows}
					rowKey={(row) => row.id}
					loading={list.loading}
					error={list.error}
					emptyText="No applications match these filters."
					onRowClick={open}
					isSelected={(row) => selected.includes(row.id)}
					sort={{
						key: sortKey,
						order,
						onSort: (key) =>
							list.setFilters({ sort: key, order: key === sortKey && order === 'desc' ? 'asc' : 'desc' }),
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
									placeholder: 'Search name or registration no.',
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
											sx={toolButton}
										>
											<DeskIcon d={DESK_ICONS.columns} size={16} />
											Columns
										</Box>
										<Box
											component="button"
											type="button"
											disabled={busy || list.total === 0}
											onClick={() => void exportList()}
											sx={{ ...toolButton, '&:disabled': { opacity: 0.55 } }}
										>
											<DeskIcon d={DESK_ICONS.download} size={16} />
											Export
										</Box>
									</>
								}
							>
								<FilterSelect
									label={speciality}
									emptyText={speciality}
									value={list.filter('speciality')}
									options={[
										{ value: '', label: `Any ${speciality.toLowerCase()}` },
										...meta.specialities.map((name) => ({ value: name, label: name })),
									]}
									onChange={(value) => list.setFilter('speciality', value)}
								/>
								<FilterSelect
									label="Status"
									emptyText="Status"
									value={list.filter('status')}
									options={STATUS_OPTIONS}
									onChange={(value) => list.setFilter('status', value)}
								/>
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
								{chips.length === 0 && <Box sx={{ color: DESK.faint }}>No filters applied</Box>}
								{chips.map((chip) => (
									<Box
										key={chip.label}
										component="button"
										type="button"
										aria-label={`Remove filter ${chip.label}`}
										onClick={chip.clear}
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
											list.setFilters({ q: '', speciality: '', status: '', overdue: '' })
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
										{SORT_NAMES[sortKey]?.[order === 'desc' ? 0 : 1] ?? sortKey}
									</Box>
								</Box>
							</Box>

							{isSuper && selected.length > 0 && (
								<Box
									sx={{
										display: 'flex',
										flexWrap: 'wrap',
										alignItems: 'center',
										gap: '12px',
										p: '8px 8px 8px 12px',
										borderRadius: '12px',
										bgcolor: DESK.primarySoft,
										border: '1px solid #2B6F7140',
									}}
								>
									<Tick on label="Clear selection" onToggle={() => setSelected([])} />
									<Box sx={{ fontSize: 13 }}>
										<Box component="b" sx={{ fontSize: 14, color: DESK.primary, mr: '6px' }}>
											{selected.length} selected
										</Box>
										· {pickedUnassigned} unassigned · oldest waiting {waitingText(pickedOldest)}
									</Box>
									<Box
										component="button"
										type="button"
										onClick={() => setSelected([])}
										sx={{
											border: 0,
											p: 0,
											bgcolor: 'transparent',
											color: DESK.primary,
											font: 'inherit',
											fontSize: 13,
											fontWeight: 700,
											textDecoration: 'underline',
											cursor: 'pointer',
										}}
									>
										Clear selection
									</Box>
									<Box sx={{ flexGrow: 1 }} />
									<Box
										component="button"
										type="button"
										aria-haspopup="menu"
										disabled={busy}
										onClick={(event: MouseEvent<HTMLElement>) => openAssign(event, selected, false)}
										sx={{
											...BUTTON,
											height: 36,
											p: '0 10px 0 14px',
											gap: '6px',
											fontSize: 13,
											fontWeight: 800,
											bgcolor: DESK.primary,
											borderColor: DESK.primary,
											color: DESK.raised,
										}}
									>
										Assign to
										<DeskIcon d={DESK_ICONS.chevronDown} size={14} />
									</Box>
								</Box>
							)}
						</Box>
					}
				/>
			</Box>

			<Menu anchorEl={columnsAnchor} open={!!columnsAnchor} onClose={() => setColumnsAnchor(null)}>
				{OPTIONAL_COLUMNS.map((column) => (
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

			<Menu
				anchorEl={assign?.anchor}
				open={!!assign}
				onClose={() => setAssign(null)}
				slotProps={{
					paper: {
						sx: { ...CARD, borderRadius: '12px', minWidth: 266, mt: '6px', boxShadow: DESK.shadowMenu },
					},
				}}
			>
				<Box
					component="li"
					role="presentation"
					sx={{ px: '14px', py: '6px', fontSize: 11, fontWeight: 800, color: DESK.muted }}
				>
					ASSIGN TO
				</Box>
				{officers.length === 0 && (
					<MenuItem disabled sx={{ fontSize: 14 }}>
						No verification officers yet
					</MenuItem>
				)}
				{officers.map((officer) => (
					<MenuItem
						key={officer.id}
						onClick={() => {
							const ids = assign?.ids ?? []
							setAssign(null)
							void assignTo(officer, ids)
						}}
						sx={{ gap: '10px', py: '6px' }}
					>
						{initials(officer.name, 28)}
						<Box sx={{ flex: 1, minWidth: 0 }}>
							<Box sx={{ fontSize: 13, fontWeight: 700, color: DESK.ink }}>{officer.name}</Box>
							<Box sx={{ fontSize: 12, color: DESK.muted }}>{officer.open} open</Box>
						</Box>
						{/* compared with the busiest officer: there is no capacity limit */}
						<Box
							aria-hidden="true"
							sx={{ width: 36, height: 5, borderRadius: '999px', bgcolor: '#E3EAEB', overflow: 'hidden' }}
						>
							<Box
								sx={{
									width: `${(officer.open / busiest) * 100}%`,
									height: '100%',
									bgcolor: DESK.primary,
								}}
							/>
						</Box>
					</MenuItem>
				))}
				{assign?.assigned && (
					<MenuItem
						onClick={() => {
							const ids = assign.ids
							setAssign(null)
							void run(() => unassignApplications(type, ids), 'Unassigned')
						}}
						sx={{
							justifyContent: 'center',
							fontSize: 13,
							fontWeight: 700,
							color: DESK.danger,
							borderTop: '1px solid #EEF2F2',
							mt: '4px',
						}}
					>
						Unassign
					</MenuItem>
				)}
			</Menu>
		</Box>
	)
}
