// src/components/layout/AdminLayout.tsx
//
// The admin console's frame: a white top bar (sidebar switch, brand, notifications, account), the teal sidebar and the page.
// What the sidebar offers depends on the role (constants/adminNav.ts).
import { useEffect, useState, type MouseEvent } from 'react'
import { Outlet, useNavigate, useLocation } from 'react-router-dom'
import { Box, CssBaseline, Drawer, Menu, MenuItem, Tooltip, useMediaQuery, useTheme } from '@mui/material'

import { useAuth } from '../../hooks/useAuth'
import { logout } from '../../features/auth/authService'
import {
	ADMIN_PROFILE_CHANGED_EVENT,
	getAdminProfile,
	type AdminProfile,
} from '../../features/admin/profile/profileService'
import { AVATAR_CHANGED_EVENT } from '../../hooks/useAvatarChange'
import AvatarTile from '../common/Avatar/AvatarTile'
import NotificationPanel from '../../features/referrals/NotificationPanel'
import DeskIcon from '../common/Icon/DeskIcon'
import { ROUTES } from '../../constants/routes'
import { ADMIN_ROLE_NAMES } from '../../constants/constants'
import { ADMIN_ICONS, ADMIN_NAV, canOpen, navItemFor } from '../../constants/adminNav'
import { customScrollbar } from '../../styles/commonStyles'
import { DESK, DESK_ICONS } from '../../styles/deskTokens'

const SIDEBAR_OPEN = 256
const SIDEBAR_CLOSED = 72
const HEADER_HEIGHT = 64
const HAIRLINE = '1px solid #E3EAEB'

const initialsOf = (text: string) =>
	text
		.split(/[\s@._]+/)
		.filter(Boolean)
		.slice(0, 2)
		.map((part) => part[0]?.toUpperCase())
		.join('') || 'A'

export default function AdminLayout() {
	const navigate = useNavigate()
	const location = useLocation()
	const { user, role } = useAuth()
	const theme = useTheme()
	const isDesktop = useMediaQuery(theme.breakpoints.up('md'))
	const [mobileOpen, setMobileOpen] = useState(false)
	const [collapsed, setCollapsed] = useState(false)
	const [menuAnchor, setMenuAnchor] = useState<HTMLElement | null>(null)
	const [isLoggingOut, setIsLoggingOut] = useState(false)
	const [profile, setProfile] = useState<AdminProfile | null>(null)

	useEffect(() => {
		const loadProfile = async () => {
			try {
				setProfile(await getAdminProfile())
			} catch {
				// The menu falls back to what the sign-in stored.
			}
		}
		void loadProfile()
	}, [])

	// the photo and name are changed on My profile: the top bar follows
	useEffect(() => {
		const photoChanged = (event: Event) => {
			const avatar_url = (event as CustomEvent<string>).detail
			setProfile((previous) => (previous ? { ...previous, avatar_url } : previous))
		}
		const profileChanged = (event: Event) => setProfile((event as CustomEvent<AdminProfile>).detail)
		window.addEventListener(AVATAR_CHANGED_EVENT, photoChanged)
		window.addEventListener(ADMIN_PROFILE_CHANGED_EVENT, profileChanged)
		return () => {
			window.removeEventListener(AVATAR_CHANGED_EVENT, photoChanged)
			window.removeEventListener(ADMIN_PROFILE_CHANGED_EVENT, profileChanged)
		}
	}, [])

	const current = navItemFor(location.pathname, location.search)
	const allowed = !current || canOpen(current, role)
	const roleName = (role && ADMIN_ROLE_NAMES[role]) || 'Admin'
	const displayName = profile?.name || user?.name || profile?.email || user?.email || roleName
	const email = profile?.email || user?.email
	const sections = ADMIN_NAV.map((section) => ({
		...section,
		items: section.items.filter((item) => canOpen(item, role)),
	})).filter((section) => section.items.length > 0)

	const toggleSidebar = () => (isDesktop ? setCollapsed((v) => !v) : setMobileOpen((v) => !v))

	const handleLogout = async () => {
		if (isLoggingOut) return
		setIsLoggingOut(true)
		try {
			await logout()
			navigate(ROUTES.ADMIN.LOGIN, { replace: true })
		} finally {
			setIsLoggingOut(false)
		}
	}

	const sidebar = (open: boolean) => (
		<Box
			component="nav"
			aria-label="Admin navigation"
			sx={{
				height: '100%',
				boxSizing: 'border-box',
				p: '16px 14px',
				background:
					'radial-gradient(80% 40% at 100% 0%, #3A8587 0%, #3A858700 70%), linear-gradient(180deg, #2B6F71 0%, #276668 100%)',
				color: DESK.raised,
				display: 'flex',
				flexDirection: 'column',
				gap: '4px',
				overflowY: 'auto',
				overflowX: 'hidden',
				...customScrollbar,
			}}
		>
			{open && (
				<Box
					component="span"
					sx={{
						p: '6px 12px',
						fontSize: 11,
						fontWeight: 800,
						letterSpacing: '0.08em',
						color: DESK.primarySoft,
					}}
				>
					{roleName.toUpperCase()}
				</Box>
			)}
			{sections.map((section) => (
				<Box key={section.label} sx={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
					{open ? (
						<Box
							component="span"
							sx={{
								p: '10px 12px 2px',
								fontSize: 11,
								fontWeight: 800,
								letterSpacing: '0.08em',
								color: '#A9D3D2',
							}}
						>
							{section.label.toUpperCase()}
						</Box>
					) : (
						<Box
							component="span"
							aria-hidden="true"
							sx={{ height: '1px', m: '6px 10px', bgcolor: '#FFFFFF2E' }}
						/>
					)}
					{section.items.map((item) => {
						const active = current?.path === item.path
						return (
							<Tooltip key={item.path} title={open ? '' : item.label} placement="right" arrow>
								<Box
									component="button"
									type="button"
									aria-current={active ? 'page' : undefined}
									aria-label={item.label}
									onClick={() => {
										navigate(item.path)
										setMobileOpen(false)
									}}
									sx={{
										height: 38,
										flexShrink: 0,
										px: '13px',
										border: 0,
										borderRadius: '10px',
										display: 'flex',
										alignItems: 'center',
										gap: '10px',
										fontFamily: 'inherit',
										fontSize: 14,
										fontWeight: 600,
										textAlign: 'left',
										whiteSpace: 'nowrap',
										cursor: 'pointer',
										bgcolor: active ? DESK.raised : 'transparent',
										color: active ? DESK.primary : DESK.primarySoft,
										'&:hover': { bgcolor: active ? DESK.raised : '#FFFFFF1F' },
										'&:focus-visible': {
											outline: `2px solid ${DESK.raised}`,
											outlineOffset: '-2px',
										},
									}}
								>
									<DeskIcon d={item.icon} size={18} />
									{open && <span>{item.label}</span>}
								</Box>
							</Tooltip>
						)
					})}
				</Box>
			))}
		</Box>
	)

	const headerButton = {
		width: 40,
		height: 40,
		p: 0,
		border: `1px solid ${DESK.lineStrong}`,
		borderRadius: '10px',
		bgcolor: DESK.raised,
		color: DESK.ink,
		display: 'flex',
		alignItems: 'center',
		justifyContent: 'center',
		cursor: 'pointer',
		flexShrink: 0,
	}

	return (
		<Box
			sx={{
				height: '100vh',
				display: 'flex',
				flexDirection: 'column',
				bgcolor: '#E9EFEF',
				color: DESK.ink,
				overflow: 'hidden',
			}}
		>
			<CssBaseline />

			<Box
				component="header"
				sx={{
					height: HEADER_HEIGHT,
					flexShrink: 0,
					boxSizing: 'border-box',
					p: '0 20px 0 16px',
					bgcolor: DESK.raised,
					borderBottom: HAIRLINE,
					display: 'flex',
					alignItems: 'center',
					gap: '12px',
				}}
			>
				<Box
					component="button"
					type="button"
					onClick={toggleSidebar}
					aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
					sx={headerButton}
				>
					<DeskIcon d={ADMIN_ICONS.menu} size={18} />
				</Box>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', minWidth: 0 }}>
					<Box
						aria-hidden="true"
						sx={{
							width: 36,
							height: 36,
							borderRadius: '10px',
							bgcolor: DESK.ink,
							color: DESK.mint,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							flexShrink: 0,
						}}
					>
						<DeskIcon d={ADMIN_ICONS.brand} size={18} strokeWidth={3} />
					</Box>
					<Box sx={{ display: 'flex', flexDirection: 'column' }}>
						<Box component="b" sx={{ fontSize: 16, lineHeight: '20px' }}>
							Karolahealth
						</Box>
						<Box component="span" sx={{ fontSize: 12, color: DESK.muted, fontWeight: 600 }}>
							Admin console
						</Box>
					</Box>
				</Box>
				<Box sx={{ flexGrow: 1 }} />
				<NotificationPanel iconColor={DESK.ink} />
				<Box aria-hidden="true" sx={{ width: '1px', height: 28, bgcolor: '#E3EAEB' }} />
				<Box
					component="button"
					type="button"
					onClick={(e: MouseEvent<HTMLElement>) => setMenuAnchor(e.currentTarget)}
					aria-haspopup="menu"
					aria-expanded={!!menuAnchor}
					aria-label={`Account menu, ${displayName}`}
					sx={{
						height: 40,
						p: '0 6px 0 2px',
						border: 0,
						borderRadius: '9999px',
						bgcolor: menuAnchor ? DESK.primarySoft : 'transparent',
						color: DESK.ink,
						display: 'flex',
						alignItems: 'center',
						gap: '4px',
						cursor: 'pointer',
					}}
				>
					<AvatarTile
						src={profile?.avatar_url}
						initials={initialsOf(displayName)}
						size={36}
						radius="round"
						bg={DESK.ink}
						ink={DESK.mint}
					/>
					<DeskIcon d={DESK_ICONS.chevronDown} size={14} />
				</Box>
				<Menu
					anchorEl={menuAnchor}
					open={!!menuAnchor}
					onClose={() => setMenuAnchor(null)}
					anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
					transformOrigin={{ vertical: 'top', horizontal: 'right' }}
					slotProps={{
						paper: {
							sx: {
								mt: '8px',
								width: 260,
								borderRadius: '14px',
								border: HAIRLINE,
								boxShadow: DESK.shadowMenu,
							},
						},
					}}
				>
					<Box
						sx={{
							p: '8px 16px 12px',
							display: 'flex',
							flexDirection: 'column',
							borderBottom: HAIRLINE,
							mb: '4px',
						}}
					>
						<Box component="b" sx={{ fontSize: 14 }}>
							{displayName}
						</Box>
						{email && email !== displayName && (
							<Box
								component="span"
								sx={{ fontSize: 12, color: DESK.muted, overflow: 'hidden', textOverflow: 'ellipsis' }}
							>
								{email}
							</Box>
						)}
						<Box component="span" sx={{ fontSize: 12, color: DESK.primary, fontWeight: 700, mt: '2px' }}>
							{roleName}
						</Box>
					</Box>
					<MenuItem
						onClick={() => {
							setMenuAnchor(null)
							navigate(ROUTES.ADMIN.PROFILE)
						}}
						sx={{ fontSize: 14, fontWeight: 600 }}
					>
						My profile
					</MenuItem>
					<MenuItem
						onClick={handleLogout}
						disabled={isLoggingOut}
						sx={{ color: DESK.danger, fontWeight: 600, fontSize: 14 }}
					>
						Sign out
					</MenuItem>
				</Menu>
			</Box>

			<Box sx={{ flexGrow: 1, minHeight: 0, display: 'flex' }}>
				{isDesktop ? (
					<Box
						sx={{
							width: collapsed ? SIDEBAR_CLOSED : SIDEBAR_OPEN,
							flexShrink: 0,
							transition: 'width 220ms cubic-bezier(.2,.8,.2,1)',
						}}
					>
						{sidebar(!collapsed)}
					</Box>
				) : (
					<Drawer
						open={mobileOpen}
						onClose={() => setMobileOpen(false)}
						slotProps={{ paper: { sx: { width: SIDEBAR_OPEN } } }}
					>
						{sidebar(true)}
					</Drawer>
				)}

				<Box
					component="main"
					sx={{ flexGrow: 1, minWidth: 0, overflowY: 'auto', p: { xs: 2, md: '24px 28px' } }}
				>
					{allowed ? (
						<Outlet context={{ adminName: profile?.name ?? null }} />
					) : (
						<Box sx={{ textAlign: 'center', mt: 8 }}>
							<Box component="h1" sx={{ fontSize: 20, fontWeight: 800, m: 0 }}>
								This page is not part of your role
							</Box>
							<Box component="p" sx={{ fontSize: 14, color: DESK.muted }}>
								You are signed in as {roleName}. Ask a super admin if you need access.
							</Box>
						</Box>
					)}
				</Box>
			</Box>
		</Box>
	)
}
