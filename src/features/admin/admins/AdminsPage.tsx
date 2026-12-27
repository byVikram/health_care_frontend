// Admin management: who can sign in to the console and what each role can do. Super admin only (the layout and the
// server both refuse anyone else).
import { Box, Menu, MenuItem } from '@mui/material'
import { useCallback, useEffect, useState, type MouseEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import AvatarTile from '../../../components/common/Avatar/AvatarTile'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import DeskDialog from '../../../components/common/Modal/DeskDialog'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import type { DataColumn } from '../../../components/common/Table/DataTable'
import UnderlineTabs from '../../../components/common/Tabs/UnderlineTabs'
import { ADMIN_ROLE_NAMES, INVITABLE_ADMIN_ROLES, type InvitableAdminRole } from '../../../constants/constants'
import { ROUTES } from '../../../constants/routes'
import { AVATAR_CHANGED_EVENT } from '../../../hooks/useAvatarChange'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import PeopleList from '../shared/people/PeopleList'
import { minutesAgoText } from '../shared/people/peopleFormat'
import { useAdminList, type AdminListQuery } from '../shared/useAdminList'
import { BUTTON } from '../verification/consoleStyles'
import {
	cancelAdminInvite,
	changeAdminRole,
	listAdmins,
	resendAdminInvite,
	setAdminSuspended,
	type AdminRow,
	type AdminStatus,
} from './adminsService'
import InviteDialog from './InviteDialog'
import RolesTable from './RolesTable'
import { TABLE_ROLES } from './roles'

const STATUS: Record<AdminStatus, { label: string; bg: string; fg: string }> = {
	active: { label: 'Active', bg: DESK.successSoft, fg: DESK.success },
	invited: { label: 'Invited', bg: DESK.primarySoft, fg: DESK.primary },
	suspended: { label: 'Suspended', bg: DESK.dangerSoft, fg: DESK.danger },
}

const ICONS = {
	history: 'M3 12a9 9 0 1 0 3-6.7L3 8M3 3v5h5M12 8v4l3 2',
	mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
	ban: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM5.7 5.7l12.6 12.6',
}

/** Something that asks first. */
type Asking =
	| { kind: 'suspend' | 'reactivate' | 'cancel'; admin: AdminRow }
	| { kind: 'role'; admin: AdminRow; role: InvitableAdminRole }

const nameOf = (admin: AdminRow) => admin.name || admin.email || 'this admin'

const initialsOf = (admin: AdminRow) =>
	nameOf(admin)
		.split(/\s+/)
		.map((part) => part[0])
		.join('')
		.slice(0, 2)
		.toUpperCase()

/** What the confirmation says, and what saying yes does. */
function question(asking: Asking) {
	const { admin } = asking
	const name = nameOf(admin)
	const released =
		admin.role === 'compliance_admin' ? ' Applications assigned to them go back to the verification queue.' : ''
	switch (asking.kind) {
		case 'suspend':
			return {
				title: `Suspend ${name}?`,
				body: `They are signed out at once and cannot use the console until you reactivate them.${released}`,
				ok: 'Suspend',
				danger: true,
				run: () => setAdminSuspended(admin.id, true),
			}
		case 'reactivate':
			return {
				title: `Reactivate ${name}?`,
				body: 'They can sign in and use the console again.',
				ok: 'Reactivate',
				danger: false,
				run: () => setAdminSuspended(admin.id, false),
			}
		case 'cancel':
			return {
				title: `Cancel the invite for ${name}?`,
				body: 'They will not be able to sign in. You can invite them again later.',
				ok: 'Cancel invite',
				danger: true,
				run: () => cancelAdminInvite(admin.id),
			}
		case 'role':
			return {
				title: `Make ${name} ${ADMIN_ROLE_NAMES[asking.role]}?`,
				body: `They are signed out and see the console of the new role when they sign in again.${released}`,
				ok: 'Change role',
				danger: false,
				run: () => changeAdminRole(admin.id, asking.role),
			}
	}
}

export default function AdminsPage() {
	const [totalAdmins, setTotalAdmins] = useState<number>()
	const fetchPage = useCallback(async ({ page, pageSize, q, filters }: AdminListQuery) => {
		const result = await listAdmins({
			page,
			page_size: pageSize,
			q: q || undefined,
			role: filters.role,
			status: filters.status,
			sort: filters.sort,
			order: filters.order,
		})
		setTotalAdmins(result.total_admins)
		return result
	}, [])
	const list = useAdminList<AdminRow>(fetchPage)
	const [params, setParams] = useSearchParams()
	const tab = params.get('tab') === 'roles' ? 'roles' : 'admins'

	const [inviting, setInviting] = useState(false)
	const [asking, setAsking] = useState<Asking | null>(null)
	const [busy, setBusy] = useState(false)
	const [roleMenu, setRoleMenu] = useState<{ admin: AdminRow; anchor: HTMLElement } | null>(null)
	const navigate = useNavigate()

	// your own photo, changed from the account menu, shows in the list too
	const { reload } = list
	useEffect(() => {
		window.addEventListener(AVATAR_CHANGED_EVENT, reload)
		return () => window.removeEventListener(AVATAR_CHANGED_EVENT, reload)
	}, [reload])

	const confirm = async () => {
		if (!asking) return
		setBusy(true)
		try {
			const res = await question(asking).run()
			const released = (res.data as { released_applications?: number } | null)?.released_applications ?? 0
			const note = released
				? ` · ${released} ${released === 1 ? 'application' : 'applications'} went back to the queue`
				: ''
			toast.success(`${res.message}${note}`)
			setAsking(null)
			reload()
		} catch {
			// the request layer has already said why
		} finally {
			setBusy(false)
		}
	}

	const resend = async (admin: AdminRow) => {
		try {
			const res = await resendAdminInvite(admin.id)
			toast.success(res.message)
		} catch {
			// the request layer has already said why
		}
	}

	const action = (
		label: string,
		icon: string,
		run: (event: MouseEvent<HTMLElement>) => void,
		colour: string = DESK.ink
	) => (
		<Box
			component="button"
			type="button"
			aria-label={label}
			title={label}
			onClick={run}
			sx={{ ...BUTTON, width: 34, height: 34, p: 0, color: colour }}
		>
			<DeskIcon d={icon} size={16} />
		</Box>
	)

	const columns: DataColumn<AdminRow>[] = [
		{
			key: 'name',
			header: 'Name',
			sortKey: 'name',
			render: (row) => (
				<Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
					<AvatarTile src={row.avatar_url} initials={initialsOf(row)} size={36} radius="round" />
					<Box sx={{ minWidth: 0 }}>
						<Box sx={{ fontWeight: 800 }}>{row.name || '—'}</Box>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>{row.email}</Box>
					</Box>
				</Box>
			),
		},
		{
			key: 'role',
			header: 'Role',
			sortKey: 'role',
			render: (row) => (
				<StatusPill
					label={ADMIN_ROLE_NAMES[row.role] ?? row.role}
					bg={row.role === 'super_admin' ? DESK.primarySoft : DESK.lineSoft}
					fg={row.role === 'super_admin' ? DESK.primary : DESK.muted}
					size="md"
				/>
			),
		},
		{ key: 'mobile', header: 'Mobile', render: (row) => row.contact_number || '—' },
		{ key: 'department', header: 'Department', render: (row) => row.department || '—' },
		{
			key: 'status',
			header: 'Status',
			sortKey: 'status',
			render: (row) => <StatusPill {...STATUS[row.status]} size="md" />,
		},
		{
			key: 'last_active',
			header: 'Last active',
			sortKey: 'last_active',
			render: (row) => minutesAgoText(row.last_active_minutes_ago),
		},
		{
			key: 'actions',
			header: '',
			align: 'right',
			render: (row) => (
				<Box sx={{ display: 'flex', justifyContent: 'flex-end', alignItems: 'center', gap: '6px' }}>
					{row.is_you && (
						<Box component="span" sx={{ fontSize: 13, color: DESK.faint }}>
							You
						</Box>
					)}
					{row.status !== 'invited' &&
						action(`Activity of ${nameOf(row)}`, ICONS.history, () =>
							navigate(`${ROUTES.ADMIN.AUDITS}?admin=${row.id}`)
						)}
					{row.can_manage && (
						<>
							{action(`Change role of ${nameOf(row)}`, DESK_ICONS.edit, (event) =>
								setRoleMenu({ admin: row, anchor: event.currentTarget })
							)}
							{row.status === 'invited' && (
								<>
									{action(
										`Send the invite to ${nameOf(row)} again`,
										ICONS.mail,
										() => void resend(row)
									)}
									{action(
										`Cancel the invite for ${nameOf(row)}`,
										DESK_ICONS.close,
										() => setAsking({ kind: 'cancel', admin: row }),
										DESK.danger
									)}
								</>
							)}
							{row.status === 'active' &&
								action(
									`Suspend ${nameOf(row)}`,
									ICONS.ban,
									() => setAsking({ kind: 'suspend', admin: row }),
									DESK.danger
								)}
							{row.status === 'suspended' &&
								action(
									`Reactivate ${nameOf(row)}`,
									DESK_ICONS.check,
									() => setAsking({ kind: 'reactivate', admin: row }),
									DESK.success
								)}
						</>
					)}
				</Box>
			),
		},
	]

	const asked = asking ? question(asking) : null

	return (
		<>
			<PeopleList
				title="Admin management"
				subtitle="People who can sign in to this console, and what each role can do."
				headerActions={
					<Box
						component="button"
						type="button"
						onClick={() => setInviting(true)}
						sx={{
							...BUTTON,
							height: 40,
							px: '18px',
							fontSize: 14,
							fontWeight: 800,
							bgcolor: DESK.primary,
							borderColor: DESK.primary,
							color: DESK.raised,
						}}
					>
						Invite admin
					</Box>
				}
				tabs={
					<UnderlineTabs
						accent
						showCounts
						ariaLabel="Admin management"
						value={tab}
						options={[
							{ value: 'admins', label: 'Admins', count: totalAdmins },
							{ value: 'roles', label: 'Roles & permissions', count: TABLE_ROLES.length },
						]}
						onChange={(value) => setParams(value === 'roles' ? { tab: 'roles' } : {}, { replace: true })}
					/>
				}
				content={tab === 'roles' ? <RolesTable /> : undefined}
				list={list}
				rowKey={(row) => row.id}
				columns={columns}
				optionalColumns={[
					{ key: 'mobile', label: 'Mobile' },
					{ key: 'department', label: 'Department' },
					{ key: 'last_active', label: 'Last active' },
				]}
				searchPlaceholder="Search name or email"
				filters={[
					{
						key: 'role',
						label: 'Role',
						options: [
							{ value: '', label: 'All roles' },
							...TABLE_ROLES.map((value) => ({ value, label: ADMIN_ROLE_NAMES[value] })),
						],
					},
					{
						key: 'status',
						label: 'Status',
						options: [
							{ value: '', label: 'Any status' },
							...Object.entries(STATUS).map(([value, pill]) => ({ value, label: pill.label })),
						],
					},
				]}
				sortNames={{
					name: ['name, Z to A', 'name, A to Z'],
					role: ['role, Z to A', 'role, A to Z'],
					status: ['status, Z to A', 'status, A to Z'],
					last_active: ['most recently active', 'longest inactive'],
				}}
				defaultSort="name"
				defaultOrder="asc"
				emptyText="No admins match."
			/>

			<Menu anchorEl={roleMenu?.anchor} open={!!roleMenu} onClose={() => setRoleMenu(null)}>
				{INVITABLE_ADMIN_ROLES.map((option) => (
					<MenuItem
						key={option.value}
						role="menuitemradio"
						aria-checked={roleMenu?.admin.role === option.value}
						selected={roleMenu?.admin.role === option.value}
						onClick={() => {
							if (roleMenu && roleMenu.admin.role !== option.value)
								setAsking({ kind: 'role', admin: roleMenu.admin, role: option.value })
							setRoleMenu(null)
						}}
						sx={{ fontSize: 14, minWidth: 210 }}
					>
						{option.label}
					</MenuItem>
				))}
			</Menu>

			{inviting && <InviteDialog onClose={() => setInviting(false)} onInvited={reload} />}

			<DeskDialog
				open={!!asked}
				title={asked?.title ?? ''}
				body={asked?.body}
				okLabel={asked?.ok ?? ''}
				cancelLabel="Back"
				danger={asked?.danger}
				busy={busy}
				onClose={() => setAsking(null)}
				onOk={() => void confirm()}
			/>
		</>
	)
}
