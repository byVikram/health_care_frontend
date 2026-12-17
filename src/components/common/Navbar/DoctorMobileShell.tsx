// src/components/common/Navbar/DoctorMobileShell.tsx
//
// The phone frame of the doctor's pages (design "Mobile · Home / Schedule"): a slim top bar (brand, notifications, avatar).
// Shown by NavbarLayout for a doctor on a phone-width screen only; desktop keeps DoctorNavBar.
import { Box, ButtonBase, Avatar } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import VerifiedUserIcon from '@mui/icons-material/VerifiedUser'
import NotificationPanel from '../../../features/referrals/NotificationPanel'
import { ROUTES } from '../../../constants/routes'
import { DESK } from '../../../styles/deskTokens'

export const MOBILE_BAR_HEIGHT = 64

/** Media query of the phone layout (MUI's xs breakpoint). */
export const PHONE_QUERY = '(max-width:599.95px)'

interface TopBarProps {
	avatarSrc?: string
	onProfileClick?: () => void
}

export function DoctorMobileTopBar({ avatarSrc, onProfileClick }: TopBarProps) {
	const navigate = useNavigate()
	return (
		<Box
			component="header"
			sx={{
				height: MOBILE_BAR_HEIGHT,
				px: '14px',
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'space-between',
				bgcolor: DESK.raised,
				borderBottom: `1px solid ${DESK.line}`,
			}}
		>
			<ButtonBase
				onClick={() => navigate(ROUTES.PORTAL.HOME_V2)}
				aria-label="Home"
				sx={{ display: 'flex', alignItems: 'center', gap: '10px', textAlign: 'left', borderRadius: '10px' }}
			>
				<Box
					sx={{
						width: 36,
						height: 36,
						borderRadius: '10px',
						bgcolor: DESK.primary,
						color: '#fff',
						display: 'grid',
						placeItems: 'center',
					}}
				>
					<VerifiedUserIcon sx={{ fontSize: 20 }} />
				</Box>
				<Box>
					<Box sx={{ fontSize: 16, fontWeight: 800, color: DESK.ink, lineHeight: 1.15 }}>Karolahealth</Box>
					<Box sx={{ fontSize: 10, fontWeight: 800, letterSpacing: '0.08em', color: DESK.muted, lineHeight: 1.2 }}>
						FOR DOCTORS
					</Box>
				</Box>
			</ButtonBase>

			<Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
				<NotificationPanel iconColor={DESK.ink} />
				<ButtonBase onClick={onProfileClick} aria-label="Account menu" sx={{ borderRadius: '50%' }}>
					<Avatar
						src={avatarSrc}
						sx={{ width: 36, height: 36, border: `2px solid ${DESK.primarySoft}`, bgcolor: DESK.primarySoft }}
					>
						{' '}
					</Avatar>
				</ButtonBase>
			</Box>
		</Box>
	)
}
