// The frame of the ICU care partner's pages: the partner header (listing state, notifications, account menu) over the page.
// Only a partner gets in; the hospital is loaded once here and shared with the pages.
import { Box, Menu, MenuItem } from '@mui/material'
import { useCallback, useEffect, useState } from 'react'
import { Link, Navigate, Outlet, useLocation, useNavigate } from 'react-router-dom'
import DeskButton from '../../../components/common/Button/DeskButton'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { USER_ROLES } from '../../../constants/constants'
import { ROUTES } from '../../../constants/routes'
import { useAuth } from '../../../hooks/useAuth'
import { fetchMyIcuHospital, icuErrorMessage, type MyIcuHospital } from '../../../services/icuService'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { logout } from '../../auth/authService'
import NotificationPanel from '../../referrals/NotificationPanel'
import { agoLabel, initialsOf } from '../icuFormat'
import { BedsPageSkeleton, ProfilePageSkeleton, UpdatePageSkeleton } from '../IcuSkeletons'
import { listingState, type IcuPartnerContext } from './useIcuHospital'

export default function IcuPartnerLayout() {
	const { accessToken, role, user } = useAuth()
	const navigate = useNavigate()
	const { pathname, search } = useLocation()
	const [hospital, setHospital] = useState<MyIcuHospital | null>(null)
	const [error, setError] = useState('')
	const [menu, setMenu] = useState<HTMLElement | null>(null)
	const [attempt, setAttempt] = useState(0)
	const isPartner = !!accessToken && role === USER_ROLES.ICU

	useEffect(() => {
		if (!isPartner) return
		let active = true
		const load = async () => {
			try {
				const data = await fetchMyIcuHospital()
				if (active) {
					setHospital(data)
					setError('')
				}
			} catch (e) {
				if (active) setError(icuErrorMessage(e, 'We could not load your hospital.'))
			}
		}
		load()
		return () => {
			active = false
		}
	}, [isPartner, attempt])

	const handleLogout = useCallback(async () => {
		setMenu(null)
		await logout()
		navigate(ROUTES.AUTH.LOGIN, { replace: true })
	}, [navigate])

	if (!accessToken) return <Navigate to={ROUTES.AUTH.LOGIN} replace />
	if (!isPartner) return <Navigate to={ROUTES.ROOT} replace />

	const state = hospital ? listingState(hospital) : null
	const name = hospital?.name || user?.name || ''

	return (
		<Box sx={{ minHeight: '100vh', bgcolor: DESK.page, color: DESK.ink }}>
			<Box component="header" sx={{ bgcolor: DESK.raised, borderBottom: `1px solid ${DESK.lineSoft}` }}>
				<Box
					sx={{
						maxWidth: 1240,
						mx: 'auto',
						px: { xs: '16px', md: '24px' },
						minHeight: 72,
						display: 'flex',
						alignItems: 'center',
						gap: '12px',
					}}
				>
					<Box
						component={Link}
						to={ROUTES.ICU.PARTNER_BEDS}
						sx={{ display: 'flex', alignItems: 'center', gap: '10px', textDecoration: 'none' }}
					>
						<Box
							sx={{
								width: 36,
								height: 36,
								borderRadius: '10px',
								bgcolor: DESK.primary,
								color: DESK.raised,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
							}}
						>
							<DeskIcon d={DESK_ICONS.shield} size={18} />
						</Box>
						<Box component="span" sx={{ fontWeight: 800, fontSize: 18, color: DESK.ink }}>
							Karolahealth
						</Box>
					</Box>
					<Box
						component="span"
						sx={{
							display: { xs: 'none', sm: 'inline' },
							px: '8px',
							py: '3px',
							borderRadius: '6px',
							bgcolor: DESK.primarySoft,
							color: DESK.primary,
							fontSize: 11,
							fontWeight: 800,
						}}
					>
						FOR ICU PARTNERS
					</Box>
					<Box sx={{ flex: 1 }} />
					{hospital && state && (
						<Box
							sx={{
								display: { xs: 'none', md: 'flex' },
								alignItems: 'center',
								gap: '6px',
								px: '14px',
								py: '8px',
								borderRadius: '999px',
								bgcolor: state.live ? DESK.successSoft : DESK.warningSoft,
								color: state.live ? DESK.success : DESK.warning,
								fontSize: 13,
								fontWeight: 800,
							}}
						>
							● {state.label}
							{state.live && ` · Updated ${agoLabel(hospital.updated_minutes_ago)}`}
						</Box>
					)}
					<NotificationPanel iconColor={DESK.ink} />
					<Box
						component="button"
						type="button"
						aria-haspopup="menu"
						onClick={(e: React.MouseEvent<HTMLElement>) => setMenu(e.currentTarget)}
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: '8px',
							maxWidth: 280,
							p: '6px 12px 6px 6px',
							borderRadius: '999px',
							border: `1px solid ${DESK.lineSoft}`,
							bgcolor: DESK.primaryTint,
							color: DESK.ink,
							font: 'inherit',
							fontWeight: 800,
							fontSize: 14,
							cursor: 'pointer',
						}}
					>
						<Box
							component="span"
							sx={{
								width: 32,
								height: 32,
								flexShrink: 0,
								borderRadius: '50%',
								bgcolor: DESK.primarySoft,
								color: DESK.primary,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								fontSize: 12,
							}}
						>
							{initialsOf(name)}
						</Box>
						<Box
							component="span"
							sx={{
								display: { xs: 'none', sm: 'block' },
								overflow: 'hidden',
								textOverflow: 'ellipsis',
								whiteSpace: 'nowrap',
							}}
						>
							{name}
						</Box>
						<DeskIcon d={DESK_ICONS.chevronDown} size={16} />
					</Box>
					<Menu anchorEl={menu} open={!!menu} onClose={() => setMenu(null)}>
						<MenuItem component={Link} to={ROUTES.ICU.PARTNER_BEDS} onClick={() => setMenu(null)}>
							ICU beds
						</MenuItem>
						<MenuItem component={Link} to={ROUTES.ICU.PARTNER_PROFILE} onClick={() => setMenu(null)}>
							Hospital profile
						</MenuItem>
						<MenuItem onClick={handleLogout}>Log out</MenuItem>
					</Menu>
				</Box>
			</Box>

			<Box component="main" sx={{ maxWidth: 1240, mx: 'auto', px: { xs: '16px', md: '24px' }, py: '28px' }}>
				{hospital ? (
					<Outlet context={{ hospital, setHospital } satisfies IcuPartnerContext} />
				) : error ? (
					<Box sx={{ textAlign: 'center', py: '60px' }}>
						<Box sx={{ mb: '14px' }}>{error}</Box>
						<DeskButton label="Try again" fullWidth={false} onClick={() => setAttempt((n) => n + 1)} />
					</Box>
				) : pathname === ROUTES.ICU.PARTNER_UPDATE ? (
					<UpdatePageSkeleton />
				) : pathname === ROUTES.ICU.PARTNER_PROFILE ? (
					<ProfilePageSkeleton section={new URLSearchParams(search).get('section')} />
				) : (
					<BedsPageSkeleton />
				)}
			</Box>
		</Box>
	)
}
