// My profile: the signed-in admin's details, photo, signed-in devices and own recent actions. Every admin role.
import { Box } from '@mui/material'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { toast } from 'react-toastify'
import AvatarTile from '../../../components/common/Avatar/AvatarTile'
import DeskButton from '../../../components/common/Button/DeskButton'
import SessionsTab from '../../../components/common/SessionsTab/SessionsTab'
import UnderlineTabs from '../../../components/common/Tabs/UnderlineTabs'
import { LinesSkeleton } from '../shared/AdminSkeletons'
import { ADMIN_ROLE_NAMES } from '../../../constants/constants'
import { ROUTES } from '../../../constants/routes'
import { useAuth } from '../../../hooks/useAuth'
import { useAvatarChange } from '../../../hooks/useAvatarChange'
import { AVATAR_ACCEPTED_TYPES } from '../../../services/avatarService'
import { DESK } from '../../../styles/deskTokens'
import { actionText, targetText, whenParts } from '../activity/activityFormat'
import { AREA_NAMES, AREAS, canUse } from '../admins/roles'
import { Field, TextInput } from '../shared/fields'
import { CAPS, CARD } from '../verification/consoleStyles'
import {
	getAdminProfile,
	getMyActivity,
	updateAdminProfile,
	type AdminProfile,
	type MyActivityRow,
} from './profileService'

type Tab = 'details' | 'devices' | 'activity'

const TABS: { value: Tab; label: string }[] = [
	{ value: 'details', label: 'Personal details' },
	{ value: 'devices', label: 'Signed-in devices' },
	{ value: 'activity', label: 'My recent activity' },
]

const PANEL = { ...CARD, p: '18px', display: 'flex', flexDirection: 'column', gap: '14px' } as const

const dayText = (iso: string | null) =>
	iso ? new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

const dayAndTime = (iso: string | null) => {
	if (!iso) return '—'
	const { day, time } = whenParts(iso)
	return `${day}, ${time.slice(0, 5)}`
}

/** A value that cannot be changed here. */
function Fixed({ label, value }: { label: string; value: string }) {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
			<Box component="span" sx={CAPS}>
				{label}
			</Box>
			<Box sx={{ minHeight: 44, display: 'flex', alignItems: 'center', fontSize: 14, overflowWrap: 'anywhere' }}>
				{value}
			</Box>
		</Box>
	)
}

export default function MyProfilePage() {
	const { role } = useAuth()
	const [params, setParams] = useSearchParams()
	const tab: Tab = TABS.find((t) => t.value === params.get('tab'))?.value ?? 'details'

	const [profile, setProfile] = useState<AdminProfile | null>(null)
	const [name, setName] = useState('')
	const [department, setDepartment] = useState('')
	const [saving, setSaving] = useState(false)
	const [activity, setActivity] = useState<MyActivityRow[] | null>(null)

	const take = useCallback((next: AdminProfile) => {
		setProfile(next)
		setName(next.name ?? '')
		setDepartment(next.department ?? '')
	}, [])

	useEffect(() => {
		const load = async () => {
			try {
				take(await getAdminProfile())
			} catch {
				toast.error('Could not load your profile.')
			}
		}
		void load()
	}, [take])

	useEffect(() => {
		if (tab !== 'activity') return
		const load = async () => {
			try {
				setActivity(await getMyActivity(10))
			} catch {
				setActivity([])
			}
		}
		void load()
	}, [tab])

	const photoInput = useRef<HTMLInputElement>(null)
	const setPhoto = useCallback(
		(avatar_url: string) => setProfile((previous) => (previous ? { ...previous, avatar_url } : previous)),
		[]
	)
	const photo = useAvatarChange({ current: profile?.avatar_url ?? '', onChanged: setPhoto })

	const dirty = !!profile && (name !== (profile.name ?? '') || department !== (profile.department ?? ''))

	const save = async () => {
		if (!name.trim()) {
			toast.warning('Please enter your name.')
			return
		}
		setSaving(true)
		try {
			const res = await updateAdminProfile({ name: name.trim(), department: department.trim() })
			take(res.data)
			toast.success(res.message)
		} catch {
			// the request layer has already said why
		} finally {
			setSaving(false)
		}
	}

	const userRole = profile?.role ?? role ?? ''
	const displayName = profile?.name || profile?.email || 'Admin'
	const initials = displayName
		.split(/\s+/)
		.map((part) => part[0])
		.join('')
		.slice(0, 2)
		.toUpperCase()

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '20px', color: DESK.ink }}>
			<Box>
				<Box component="h1" sx={{ m: 0, fontSize: 26, fontWeight: 800 }}>
					My profile
				</Box>
				<Box sx={{ fontSize: 14, color: DESK.muted }}>Your details, devices and recent activity.</Box>
			</Box>

			<Box
				sx={{
					display: 'grid',
					gridTemplateColumns: { xs: 'minmax(0, 1fr)', lg: '300px minmax(0, 1fr)' },
					gap: '16px',
					alignItems: 'start',
				}}
			>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
					<Box component="section" sx={{ ...PANEL, alignItems: 'center', textAlign: 'center' }}>
						<AvatarTile
							src={profile?.avatar_url}
							initials={initials}
							size={96}
							radius="round"
							bg={DESK.ink}
							ink={DESK.mint}
						/>
						<Box sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px' }}>
							<DeskButton
								label={profile?.avatar_url ? 'Change photo' : 'Add photo'}
								kind="secondary"
								size="sm"
								disabled={!profile || photo.busy}
								onClick={() => photoInput.current?.click()}
							/>
							{profile?.avatar_url && (
								<DeskButton
									label="Remove"
									kind="danger"
									size="sm"
									disabled={photo.busy}
									onClick={() => void photo.remove()}
								/>
							)}
						</Box>
						<input
							ref={photoInput}
							type="file"
							accept={AVATAR_ACCEPTED_TYPES.join(',')}
							hidden
							aria-label="Upload profile photo"
							onChange={(event) => {
								const file = event.target.files?.[0]
								event.target.value = ''
								if (file) void photo.change(file)
							}}
						/>
						<Box>
							<Box sx={{ fontSize: 17, fontWeight: 800 }}>{displayName}</Box>
							<Box sx={{ fontSize: 13, fontWeight: 700, color: DESK.primary }}>
								{ADMIN_ROLE_NAMES[userRole] ?? userRole}
							</Box>
						</Box>
						<Box sx={{ width: '100%', display: 'flex', flexDirection: 'column', gap: '8px', fontSize: 13 }}>
							{[
								['Department', profile?.department || '—'],
								['Member since', dayText(profile?.member_since ?? null)],
								['Last sign-in', dayAndTime(profile?.last_sign_in_at ?? null)],
							].map(([label, value]) => (
								<Box key={label} sx={{ display: 'flex', justifyContent: 'space-between', gap: '12px' }}>
									<Box component="span" sx={{ color: DESK.muted }}>
										{label}
									</Box>
									<Box component="b" sx={{ textAlign: 'right' }}>
										{value}
									</Box>
								</Box>
							))}
						</Box>
					</Box>

					<Box component="section" sx={PANEL}>
						<Box component="h2" sx={{ m: 0, fontSize: 16, fontWeight: 800 }}>
							Role & access
						</Box>
						<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
							{[
								'Dashboard',
								...AREAS.filter((area) => canUse(userRole, area)).map((a) => AREA_NAMES[a]),
							].map((access) => (
								<Box
									key={access}
									component="span"
									sx={{
										p: '4px 10px',
										borderRadius: '8px',
										bgcolor: DESK.primarySoft,
										color: DESK.primary,
										fontSize: 12,
										fontWeight: 700,
									}}
								>
									{access}
								</Box>
							))}
						</Box>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>Roles are changed in Admin management.</Box>
					</Box>
				</Box>

				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px', minWidth: 0 }}>
					<UnderlineTabs
						accent
						ariaLabel="My profile"
						value={tab}
						options={TABS}
						onChange={(value) => setParams(value === 'details' ? {} : { tab: value }, { replace: true })}
					/>

					{tab === 'details' && (
						<Box component="section" sx={PANEL}>
							<Box sx={{ fontSize: 13, color: DESK.muted }}>
								Other admins see your name in the activity log and on assignments.
							</Box>
							<Box
								sx={{
									display: 'grid',
									gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
									gap: '14px',
								}}
							>
								<Field label="FULL NAME">
									<TextInput value={name} onChange={setName} maxLength={150} />
								</Field>
								<Field label="DEPARTMENT">
									<TextInput value={department} onChange={setDepartment} maxLength={100} />
								</Field>
								<Fixed label="WORK EMAIL" value={profile?.email ?? '—'} />
								<Fixed label="MOBILE NUMBER" value={profile?.contact_number ?? '—'} />
							</Box>
							<Box sx={{ fontSize: 12, color: DESK.muted }}>
								Your email and mobile number are how you sign in, so they can’t be changed here.
							</Box>
							<Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
								{dirty && profile && (
									<DeskButton label="Discard" kind="secondary" onClick={() => take(profile)} />
								)}
								<DeskButton
									label="Save"
									kind="primary"
									disabled={!dirty}
									loading={saving}
									onClick={() => void save()}
								/>
							</Box>
						</Box>
					)}

					{tab === 'devices' && <SessionsTab staff />}

					{tab === 'activity' && (
						<Box component="section" sx={PANEL}>
							<Box
								sx={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', gap: '8px' }}
							>
								<Box sx={{ fontSize: 13, color: DESK.muted }}>Your last 10 actions in the console.</Box>
								{canUse(userRole, 'audit') && profile && (
									<Box
										component={Link}
										to={`${ROUTES.ADMIN.AUDITS}?admin=${profile.id}`}
										sx={{ fontSize: 13, fontWeight: 700, color: DESK.primary }}
									>
										View full log
									</Box>
								)}
							</Box>
							{activity === null && <LinesSkeleton label="Loading your activity" />}
							{activity?.length === 0 && (
								<Box sx={{ fontSize: 14, color: DESK.muted }}>Nothing recorded yet.</Box>
							)}
							<Box>
								{activity?.map((row) => (
									<Box
										key={row.id}
										sx={{
											display: 'flex',
											justifyContent: 'space-between',
											gap: '12px',
											py: '10px',
											borderTop: `1px solid ${DESK.lineSoft}`,
										}}
									>
										<Box sx={{ minWidth: 0 }}>
											<Box sx={{ fontSize: 14, fontWeight: 800 }}>{actionText(row)}</Box>
											<Box sx={{ fontSize: 12, color: DESK.muted }}>{targetText(row)}</Box>
										</Box>
										<Box sx={{ fontSize: 12, color: DESK.muted, whiteSpace: 'nowrap' }}>
											{dayAndTime(row.created_at)}
										</Box>
									</Box>
								))}
							</Box>
						</Box>
					)}
				</Box>
			</Box>
		</Box>
	)
}
