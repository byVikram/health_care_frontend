// src/components/common/SessionsTab/SessionsTab.tsx
//
// "Login & security": the devices the account is logged in on, the same as the app's screen. A login from another device in the last
// 24 hours is flagged with a "Was this you?" alert ("No, log it out" / "Yes, it was me"); each other device can be logged out (after
// a confirmation), or all of them at once. Logging out a device never cancels bookings.
import { useState, useEffect } from 'react'
import { Box } from '@mui/material'
import DeskButton from '../Button/DeskButton'
import DeskDialog from '../Modal/DeskDialog'
import DeskIcon from '../Icon/DeskIcon'
import { ProfileRowsSkeleton } from '../ProfileShell/ProfileSkeleton'
import ProfileCard, { ProfileGrid, Notice } from '../ProfileShell/ProfileCard'
import StatusPill from '../StatusPill/StatusPill'
import { PROFILE_ICONS } from '../ProfileShell/profileIcons'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import ApiService from '../../../services/apiService'
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import { toast } from 'react-toastify'

interface Session {
	id: string
	device_type: string
	device_name: string
	ip_address: string
	login_at: string
	last_active_at: string
	is_active: boolean
	is_current: boolean
	/** Logged in within the last 24 hours from another device and not confirmed yet. */
	is_new?: boolean
}

// Simplistic UA parser – kept identical for consistency
function parseDeviceName(ua: string) {
	if (!ua) return { isMobile: false, label: 'Unknown Device' }
	const isMobile = /Mobile|Android|iP(hone|od|ad)/i.test(ua)
	let os = 'Unknown OS'
	if (/Windows NT/i.test(ua)) os = 'Windows'
	// iPhone / iPad user agents also contain "Mac OS X", so iOS is tested first
	else if (/iOS|iPhone|iPad|iPod/i.test(ua)) os = 'iOS'
	else if (/Mac OS X/i.test(ua)) os = 'macOS'
	else if (/Android/i.test(ua)) os = 'Android'
	else if (/Linux/i.test(ua)) os = 'Linux'

	let browser = 'Unknown Browser'
	if (/Chrome/i.test(ua) && !/Edg/i.test(ua)) browser = 'Chrome'
	else if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari'
	else if (/Firefox/i.test(ua)) browser = 'Firefox'
	else if (/Edg/i.test(ua)) browser = 'Edge'

	return { isMobile, label: `${os} · ${browser}` }
}

/** "2 hours ago", "Just now", "3 days ago". */
const relativeTime = (iso: string) => {
	const minutes = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000))
	if (minutes < 1) return 'Just now'
	if (minutes < 60) return `${minutes} minute${minutes === 1 ? '' : 's'} ago`
	const hours = Math.floor(minutes / 60)
	if (hours < 24) return `${hours} hour${hours === 1 ? '' : 's'} ago`
	const days = Math.floor(hours / 24)
	return `${days} day${days === 1 ? '' : 's'} ago`
}

function SectionCaption({ children }: { children: string }) {
	return (
		<Box
			sx={{
				fontSize: 11,
				fontWeight: 800,
				letterSpacing: '0.06em',
				color: DESK.muted,
				textTransform: 'uppercase',
			}}
		>
			{children}
		</Box>
	)
}

type Ask = { kind: 'one'; session: Session } | { kind: 'all' } | null

/** `staff`: the admin console's use, which has no bookings to speak of and gives the list the full width. */
export default function SessionsTab({ staff = false }: { staff?: boolean }) {
	const [sessions, setSessions] = useState<Session[]>([])
	const [loading, setLoading] = useState(true)
	const [busyId, setBusyId] = useState<string | null>(null)
	const [ask, setAsk] = useState<Ask>(null)
	const [asking, setAsking] = useState(false)
	// after "No, log it out" the alert is replaced by a short status
	const [secured, setSecured] = useState(false)

	// the skeleton shows on the first load only; a refresh after an action updates the list in place
	const fetchSessions = async () => {
		try {
			const res = await ApiService.get<{ success: boolean; data: Session[] }>(API_ENDPOINTS.AUTH.SESSIONS)
			if (res.data?.success) {
				setSessions(res.data.data)
			}
		} catch (err) {
			// ApiService already toasts the server's message
			console.error('Failed to fetch sessions', err)
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		void fetchSessions()
	}, [])

	const logOutOne = async (session: Session) => {
		await ApiService.delete(API_ENDPOINTS.AUTH.SESSION_LOGOUT(session.id))
		await fetchSessions()
	}

	const confirmAsk = async () => {
		if (!ask) return
		setAsking(true)
		try {
			if (ask.kind === 'one') {
				await logOutOne(ask.session)
				toast.success(`${parseDeviceName(ask.session.device_name).label} logged out`)
			} else {
				const res = await ApiService.delete<{ data: { revoked: number } }>(API_ENDPOINTS.AUTH.SESSIONS_OTHERS)
				const n = res.data?.data?.revoked ?? 0
				toast.success(n ? `Logged out of ${n} other device${n > 1 ? 's' : ''}` : 'No other devices')
				await fetchSessions()
			}
		} catch (err) {
			console.error('Failed to log out', err)
		} finally {
			setAsking(false)
			setAsk(null)
		}
	}

	const notMe = async (session: Session) => {
		setBusyId(session.id)
		try {
			await logOutOne(session)
			setSecured(true)
		} catch (err) {
			console.error('Failed to log out the device', err)
		} finally {
			setBusyId(null)
		}
	}

	const wasMe = async (session: Session) => {
		setBusyId(session.id)
		try {
			await ApiService.post(API_ENDPOINTS.AUTH.SESSION_ACKNOWLEDGE(session.id), {})
			toast.success('Thanks for confirming')
			await fetchSessions()
		} catch (err) {
			console.error('Failed to confirm the login', err)
		} finally {
			setBusyId(null)
		}
	}

	const renderRow = (session: Session) => {
		const { isMobile, label } = parseDeviceName(session.device_name)
		const flagged = Boolean(session.is_new)
		return (
			<Box
				key={session.id}
				sx={{
					display: 'flex',
					alignItems: 'center',
					gap: '14px',
					py: '12px',
					borderTop: `1px solid ${DESK.lineSoft}`,
					flexWrap: { xs: 'wrap', sm: 'nowrap' },
				}}
			>
				<Box
					sx={{
						width: 40,
						height: 40,
						borderRadius: '10px',
						bgcolor: flagged ? DESK.warningSoft : DESK.primaryTint,
						color: flagged ? DESK.warning : DESK.primary,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						flexShrink: 0,
					}}
				>
					<DeskIcon
						d={session.device_type === 'mobile' || isMobile ? PROFILE_ICONS.mobile : PROFILE_ICONS.device}
						size={20}
					/>
				</Box>
				<Box sx={{ flexGrow: 1, minWidth: 0 }}>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
						<Box component="b" sx={{ fontSize: 14, overflowWrap: 'anywhere' }}>
							{label}
						</Box>
						{flagged ? <StatusPill tone="wait" label="New login" /> : null}
					</Box>
					<Box sx={{ fontSize: 12.5, color: DESK.muted }}>
						<Box component="span" sx={{ fontFamily: 'monospace' }}>
							{session.ip_address}
						</Box>
						{' · Last active: '}
						{new Date(session.last_active_at).toLocaleString([], {
							dateStyle: 'medium',
							timeStyle: 'short',
						})}
					</Box>
				</Box>
				{session.is_current ? (
					<StatusPill tone="ok" label="Active now" />
				) : (
					<DeskButton
						label="Log out"
						kind="danger"
						size="sm"
						onClick={() => setAsk({ kind: 'one', session })}
					/>
				)}
			</Box>
		)
	}

	const current = sessions.filter((s) => s.is_current)
	const others = sessions.filter((s) => !s.is_current)
	const flaggedSession = others.find((s) => s.is_new)

	return (
		<>
			<ProfileGrid>
				{flaggedSession ? (
					<Box sx={{ gridColumn: 'span 2' }}>
						<Box
							role="alert"
							sx={{
								display: 'flex',
								flexDirection: 'column',
								gap: '10px',
								p: '16px 18px',
								borderRadius: '12px',
								bgcolor: DESK.warningSoft,
								border: `1px solid ${DESK.warningLine}`,
							}}
						>
							<Box>
								<Box component="b" sx={{ display: 'block', fontSize: 15, color: DESK.warning }}>
									New login on your account
								</Box>
								<Box sx={{ fontSize: 13 }}>
									{[parseDeviceName(flaggedSession.device_name).label, flaggedSession.ip_address]
										.filter(Boolean)
										.join(' · ')}
								</Box>
								<Box sx={{ fontSize: 13, color: DESK.muted }}>
									{relativeTime(flaggedSession.login_at)}
								</Box>
							</Box>
							<Box component="b" sx={{ fontSize: 13 }}>
								Was this you?
							</Box>
							<Box sx={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
								<DeskButton
									label="No, log it out"
									kind="secondary"
									disabled={busyId === flaggedSession.id}
									onClick={() => void notMe(flaggedSession)}
								/>
								<DeskButton
									label="Yes, it was me"
									kind="primary"
									loading={busyId === flaggedSession.id}
									onClick={() => void wasMe(flaggedSession)}
								/>
							</Box>
						</Box>
					</Box>
				) : null}
				{secured && !flaggedSession ? (
					<Box sx={{ gridColumn: 'span 2' }}>
						<Notice>
							<Box component="b" sx={{ display: 'block', fontSize: 14 }}>
								That device is logged out
							</Box>
							If someone else knows your OTP, contact support.
						</Notice>
					</Box>
				) : null}

				<Box sx={{ display: 'contents', '& > *': staff ? { gridColumn: '1 / -1' } : undefined }}>
					<ProfileCard
						title="Logged-in devices"
						sub="Review and manage your active login sessions across all devices."
						action={
							loading ? null : (
								<Box component="span" sx={{ fontSize: 13, fontWeight: 700, color: DESK.muted }}>
									{sessions.length} {sessions.length === 1 ? 'device' : 'devices'}
								</Box>
							)
						}
					>
						{loading ? (
							<ProfileRowsSkeleton rows={3} />
						) : sessions.length === 0 ? (
							<Box sx={{ fontSize: 13, color: DESK.muted }}>No active sessions found.</Box>
						) : (
							<>
								{current.length > 0 ? (
									<Box>
										<SectionCaption>This device</SectionCaption>
										{current.map(renderRow)}
									</Box>
								) : null}
								<Box>
									<SectionCaption>Other devices</SectionCaption>
									{others.length > 0 ? (
										others.map(renderRow)
									) : (
										<Box sx={{ fontSize: 13, color: DESK.muted, py: '12px' }}>
											You’re only logged in on this device
										</Box>
									)}
								</Box>
								{others.length > 0 ? (
									<Box>
										<DeskButton
											label="Log out of all other devices"
											kind="danger"
											onClick={() => setAsk({ kind: 'all' })}
										/>
									</Box>
								) : null}
							</>
						)}
					</ProfileCard>
				</Box>

				<Box sx={{ gridColumn: 'span 2' }}>
					<Notice>
						<Box component="b" sx={{ display: 'block', fontSize: 14 }}>
							Don’t recognise a device?
						</Box>
						{staff
							? 'Log it out now, then tell a super admin.'
							: 'Log it out now. If someone else knows your OTP, contact support. Logging out never cancels bookings.'}
					</Notice>
				</Box>
			</ProfileGrid>

			<DeskDialog
				variant="destructive"
				icon={DESK_ICONS.lock}
				open={ask !== null}
				title={
					ask?.kind === 'one'
						? `Log out ${parseDeviceName(ask.session.device_name).label}?`
						: 'Log out of all other devices?'
				}
				body={
					(ask?.kind === 'all'
						? 'Every device except this one will need an OTP to log in again.'
						: 'That device will need an OTP to log in again.') +
					(staff ? '' : ' Bookings are not affected.')
				}
				okLabel="Log out"
				cancelLabel="Cancel"
				danger
				busy={asking}
				width={420}
				onClose={() => !asking && setAsk(null)}
				onOk={() => void confirmAsk()}
			/>
		</>
	)
}
