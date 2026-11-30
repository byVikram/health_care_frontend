import { useState, useEffect } from 'react'
import { Box, CircularProgress } from '@mui/material'
import DeskButton from '../Button/DeskButton'
import DeskIcon from '../Icon/DeskIcon'
import ProfileCard, { ProfileGrid } from '../ProfileShell/ProfileCard'
import StatusPill from '../StatusPill/StatusPill'
import { PROFILE_ICONS } from '../ProfileShell/profileIcons'
import { DESK } from '../../../styles/deskTokens'
import ApiService from '../../../services/apiService'
import { API_ENDPOINTS } from '../../../constants/apiUrls'
import { toast } from 'react-toastify'
import { clearAuth } from '../../../hooks/useAuth'
import { useNavigate } from 'react-router-dom'

interface Session {
	id: string
	device_type: string
	device_name: string
	ip_address: string
	login_at: string
	last_active_at: string
	is_active: boolean
	is_current: boolean
}

// Simplistic UA parser – kept identical for consistency
function parseDeviceName(ua: string) {
	if (!ua) return { isMobile: false, label: 'Unknown Device' }
	const isMobile = /Mobile|Android|iP(hone|od|ad)/i.test(ua)
	let os = 'Unknown OS'
	if (/Windows NT/i.test(ua)) os = 'Windows'
	else if (/Mac OS X/i.test(ua)) os = 'macOS'
	else if (/Android/i.test(ua)) os = 'Android'
	else if (/Linux/i.test(ua)) os = 'Linux'
	else if (/iOS|iPhone|iPad/i.test(ua)) os = 'iOS'

	let browser = 'Unknown Browser'
	if (/Chrome/i.test(ua) && !/Edg/i.test(ua)) browser = 'Chrome'
	else if (/Safari/i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari'
	else if (/Firefox/i.test(ua)) browser = 'Firefox'
	else if (/Edg/i.test(ua)) browser = 'Edge'

	return { isMobile, label: `${os} · ${browser}` }
}

function SectionCaption({ children }: { children: string }) {
	return (
		<Box sx={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.06em', color: DESK.muted, textTransform: 'uppercase' }}>
			{children}
		</Box>
	)
}

export default function SessionsTab() {
	const [sessions, setSessions] = useState<Session[]>([])
	const [loading, setLoading] = useState(true)
	const [loggingOutId, setLoggingOutId] = useState<string | null>(null)
	const navigate = useNavigate()

	const fetchSessions = async () => {
		try {
			setLoading(true)
			const res = await ApiService.get<{ success: boolean; data: Session[] }>(API_ENDPOINTS.AUTH.SESSIONS)
			if (res.data?.success) {
				setSessions(res.data.data)
			}
		} catch (err) {
			console.error('Failed to fetch sessions', err)
			toast.error('Failed to load sessions')
		} finally {
			setLoading(false)
		}
	}

	useEffect(() => {
		fetchSessions()
	}, [])

	const handleLogout = async (session: Session) => {
		try {
			setLoggingOutId(session.id)
			await ApiService.delete(API_ENDPOINTS.AUTH.SESSION_LOGOUT(session.id))
			toast.success('Session logged out successfully')

			if (session.is_current) {
				clearAuth()
				navigate('/login', { replace: true })
			} else {
				fetchSessions()
			}
		} catch (err) {
			console.error('Logout failed', err)
			toast.error('Failed to logout session')
		} finally {
			setLoggingOutId(null)
		}
	}

	const renderRow = (session: Session) => {
		const { isMobile, label } = parseDeviceName(session.device_name)
		const busy = loggingOutId === session.id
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
						bgcolor: DESK.primaryTint,
						color: DESK.primary,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						flexShrink: 0,
					}}
				>
					<DeskIcon d={session.device_type === 'mobile' || isMobile ? PROFILE_ICONS.mobile : PROFILE_ICONS.device} size={20} />
				</Box>
				<Box sx={{ flexGrow: 1, minWidth: 0 }}>
					<Box sx={{ fontSize: 14, fontWeight: 800, overflowWrap: 'anywhere' }}>{label}</Box>
					<Box sx={{ fontSize: 12.5, color: DESK.muted }}>
						<Box component="span" sx={{ fontFamily: 'monospace' }}>
							{session.ip_address}
						</Box>
						{' · Last active: '}
						{new Date(session.last_active_at).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}
					</Box>
				</Box>
				{session.is_current ? <StatusPill tone="ok" label="Active now" /> : null}
				<DeskButton
					label={busy ? 'Logging out...' : 'Log out'}
					kind={session.is_current ? 'secondary' : 'danger'}
					size="sm"
					disabled={busy}
					onClick={() => handleLogout(session)}
				/>
			</Box>
		)
	}

	const current = sessions.filter((s) => s.is_current)
	const others = sessions.filter((s) => !s.is_current)

	return (
		<ProfileGrid>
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
					<Box sx={{ display: 'flex', justifyContent: 'center', p: 3 }}>
						<CircularProgress size={28} sx={{ color: DESK.primary }} />
					</Box>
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
						{others.length > 0 ? (
							<Box>
								<SectionCaption>Other devices</SectionCaption>
								{others.map(renderRow)}
							</Box>
						) : null}
					</>
				)}
			</ProfileCard>
		</ProfileGrid>
	)
}
