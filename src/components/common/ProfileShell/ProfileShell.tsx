// src/components/common/ProfileShell/ProfileShell.tsx
/* eslint-disable react-refresh/only-export-components */
//
// The frame of every profile screen in the desktop design (patient and doctor): breadcrumb, a left column (identity card with the
// completion bar, then the grouped section list and Log out) and the main column (page title + the screen's cards). The screens own
// their data and saves; this only lays them out. Plain MUI inputs inside `children` take the design's look (44px, 10px radius, teal
// focus) through PROFILE_FIELD_SX, so the screens keep using AppInput / AppSelect.
import Breadcrumbs from '../Breadcrumbs/Breadcrumbs'
import { Box, useMediaQuery } from '@mui/material'
import { useLocation } from 'react-router-dom'
import { useState } from 'react'
import ArrowBack from '@mui/icons-material/ArrowBack'
import type { ReactNode } from 'react'
import AvatarTile from '../Avatar/AvatarTile'
import DeskIcon from '../Icon/DeskIcon'
import { DESK } from '../../../styles/deskTokens'
import { PROFILE_ICONS } from './profileIcons'

export interface ProfileNavItem {
	id: string
	label: string
	/** The second, smaller line under the label. */
	sub?: string
	/** SVG path of the icon (PROFILE_ICONS). */
	icon: string
	tileBg: string
	tileInk: string
	/** A small amber tag at the end of the row ("1 incomplete"). */
	badge?: string
	/** The row opens something outside the profile (shows the arrow-out icon). */
	external?: boolean
}

export interface ProfileNavGroup {
	title: string
	items: ProfileNavItem[]
}

export interface ProfileIdentity {
	name: string
	/** Image link, or empty for the initial. */
	avatar?: string
	/** The line under the name (mobile number, specialty and years). */
	line?: string
	/** A green tag under the line ("Mobile verified"). */
	verified?: string
	/** 0-100. */
	completion: number
	/** The right-hand word on the bar ("Almost done"). */
	completionHint?: string
}

interface ProfileShellProps {
	identity: ProfileIdentity
	groups: ProfileNavGroup[]
	activeId: string
	onSelect: (id: string) => void
	onLogout?: () => void
	/** Breadcrumb after "Home"; the last one is the current screen. A crumb with `onClick` is a link back to that screen. */
	crumbs: (string | { label: string; onClick?: () => void })[]
	title: string
	subtitle?: string
	/** The back arrow next to the title; its label is the accessible name ("All family members"). */
	back?: { label: string; onClick: () => void }
	onHome?: () => void
	children: ReactNode
}

/** How MUI inputs inside the main column look in this design. */
export const PROFILE_FIELD_SX = {
	'& .MuiOutlinedInput-root': {
		borderRadius: '10px',
		bgcolor: '#FFFFFF',
		fontSize: 15,
		color: DESK.ink,
		'& fieldset': { borderColor: DESK.field },
		'&:hover fieldset': { borderColor: DESK.faint },
		'&.Mui-focused fieldset': { borderColor: DESK.primary, borderWidth: 1 },
		'&.Mui-focused': { boxShadow: '0 0 0 3px #2B6F711F' },
		'&.Mui-disabled': { bgcolor: DESK.page },
	},
	'& .MuiOutlinedInput-root:not(.MuiInputBase-multiline)': { minHeight: 44 },
	'& .MuiInputBase-input': { fontSize: 15 },
	'& .MuiTypography-caption': { fontSize: 13, fontWeight: 700, color: DESK.ink },
} as const

function RailRow({
	item,
	active,
	onSelect,
}: {
	item: ProfileNavItem
	active: boolean
	onSelect: (id: string) => void
}) {
	return (
		<Box
			component="button"
			type="button"
			onClick={() => onSelect(item.id)}
			aria-current={active ? 'page' : undefined}
			sx={{
				position: 'relative',
				display: 'flex',
				alignItems: 'center',
				gap: '12px',
				width: '100%',
				minHeight: 56,
				p: '8px 12px',
				border: 0,
				borderRadius: '12px',
				bgcolor: active ? DESK.primaryTint : 'transparent',
				color: DESK.ink,
				textAlign: 'left',
				fontFamily: 'inherit',
				cursor: 'pointer',
				'&:hover': { bgcolor: active ? DESK.primaryTint : DESK.page },
			}}
		>
			<Box
				component="span"
				aria-hidden="true"
				sx={{
					position: 'absolute',
					left: 0,
					top: 12,
					bottom: 12,
					width: 3,
					borderRadius: '9999px',
					bgcolor: active ? DESK.primary : 'transparent',
				}}
			/>
			<Box
				component="span"
				sx={{
					flexShrink: 0,
					width: 36,
					height: 36,
					borderRadius: '10px',
					bgcolor: item.tileBg,
					color: item.tileInk,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
				}}
			>
				<DeskIcon d={item.icon} size={18} />
			</Box>
			<Box component="span" sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>
				<Box component="span" sx={{ fontSize: 14, lineHeight: '20px', fontWeight: active ? 800 : 700 }}>
					{item.label}
				</Box>
				{item.sub ? (
					<Box
						component="span"
						sx={{
							fontSize: 12,
							lineHeight: '16px',
							color: DESK.muted,
							whiteSpace: 'nowrap',
							overflow: 'hidden',
							textOverflow: 'ellipsis',
						}}
					>
						{item.sub}
					</Box>
				) : null}
			</Box>
			{item.badge ? (
				<Box
					component="span"
					sx={{
						flexShrink: 0,
						px: '8px',
						py: '2px',
						borderRadius: '6px',
						bgcolor: DESK.warningSoft,
						color: DESK.warning,
						fontSize: 11,
						fontWeight: 800,
						whiteSpace: 'nowrap',
					}}
				>
					{item.badge}
				</Box>
			) : null}
			{item.external ? (
				<Box component="span" sx={{ flexShrink: 0, display: 'flex', color: DESK.faint }}>
					<DeskIcon d={PROFILE_ICONS.ext} size={14} />
				</Box>
			) : null}
		</Box>
	)
}

/** The first letter of a name, for the photo tile when there is no photo. */
export const initialOf = (name?: string) => (name ?? '').trim().slice(0, 1).toUpperCase()

export default function ProfileShell({
	identity,
	groups,
	activeId,
	onSelect,
	onLogout,
	crumbs,
	title,
	subtitle,
	back,
	onHome,
	children,
}: ProfileShellProps) {
	const pct = Math.max(0, Math.min(100, Math.round(identity.completion)))
	// On a phone the profile is two steps: the list of sections, then one section full-screen with a back arrow.
	const isPhone = useMediaQuery('(max-width:899.95px)')
	const { search } = useLocation()
	const hasTabLink = new URLSearchParams(search).has('tab')
	// The choice is remembered with the address it was made at; a new link (?tab=) starts from its own default.
	const [view, setView] = useState({ menu: !hasTabLink, at: search })
	const phoneMenu = view.at === search ? view.menu : !hasTabLink
	const showMenu = !isPhone || phoneMenu
	const showDetail = !isPhone || !phoneMenu
	const phoneBack = isPhone && !back ? { label: 'Profile', onClick: () => setView({ menu: true, at: search }) } : back
	const handleSelect = (id: string) => {
		onSelect(id)
		setView({ menu: false, at: search })
		if (isPhone) window.scrollTo({ top: 0 })
	}
	return (
		<Box
			sx={{
				bgcolor: DESK.page,
				minHeight: 'calc(100vh - 64px)',
				color: DESK.ink,
				py: { xs: 2, md: 3 },
				px: { xs: 2, md: 3 },
			}}
		>
			<Box sx={{ maxWidth: 1200, mx: 'auto', display: 'flex', flexDirection: 'column', gap: '18px' }}>
				<Box sx={{ display: { xs: 'none', md: 'block' } }}>
					<Breadcrumbs
						onHome={onHome}
						items={crumbs.map((crumb, i) =>
							typeof crumb === 'string' || i === crumbs.length - 1
								? { label: typeof crumb === 'string' ? crumb : crumb.label }
								: crumb
						)}
					/>
				</Box>

				<Box
					sx={{
						display: 'flex',
						gap: '28px',
						alignItems: 'flex-start',
						flexDirection: { xs: 'column', md: 'row' },
					}}
				>
					<Box
						component="aside"
						sx={{
							display: showMenu ? 'flex' : 'none',
							flexShrink: 0,
							width: { xs: '100%', md: 330 },
							flexDirection: 'column',
							gap: '16px',
							position: { md: 'sticky' },
							top: { md: 88 },
						}}
					>
						<Box
							component="section"
							aria-label="Your profile"
							sx={{
								p: '20px',
								borderRadius: '20px',
								background: 'linear-gradient(135deg, #0c7c7c 0%, #0a6666 100%)',
								color: '#FFFFFF',
								display: 'flex',
								flexDirection: 'column',
								gap: '16px',
							}}
						>
							<Box sx={{ display: 'flex', alignItems: 'center', gap: '14px' }}>
								<Box
									sx={{
										flexShrink: 0,
										borderRadius: '9999px',
										boxShadow: `0 0 0 2px ${DESK.mint}`,
										display: 'flex',
									}}
								>
									<AvatarTile
										src={identity.avatar}
										initials={initialOf(identity.name)}
										size={64}
										radius="round"
									/>
								</Box>
								<Box
									sx={{
										flexGrow: 1,
										minWidth: 0,
										display: 'flex',
										flexDirection: 'column',
										gap: '4px',
									}}
								>
									<Box
										component="b"
										sx={{ fontSize: 20, lineHeight: '26px', overflowWrap: 'anywhere' }}
									>
										{identity.name || '—'}
									</Box>
									{identity.line ? (
										<Box component="span" sx={{ fontSize: 13, color: DESK.mintText }}>
											{identity.line}
										</Box>
									) : null}
									{identity.verified ? (
										<Box
											component="span"
											sx={{
												alignSelf: 'flex-start',
												display: 'inline-flex',
												alignItems: 'center',
												gap: '4px',
												height: 22,
												px: '8px',
												borderRadius: '6px',
												bgcolor: DESK.successSoft,
												color: DESK.success,
												fontSize: 11,
												fontWeight: 800,
											}}
										>
											<DeskIcon
												d="M12 3l8 3v6c0 4.5-3.4 8.2-8 9-4.6-.8-8-4.5-8-9V6zM8.5 12l2.5 2.5 4.5-4.5"
												size={12}
												strokeWidth={2.4}
											/>
											{identity.verified}
										</Box>
									) : null}
								</Box>
							</Box>
							<Box
								sx={{
									p: '12px',
									borderRadius: '12px',
									bgcolor: '#FFFFFF14',
									display: 'flex',
									flexDirection: 'column',
									gap: '8px',
								}}
							>
								<Box
									sx={{
										display: 'flex',
										justifyContent: 'space-between',
										fontSize: 13,
										fontWeight: 700,
									}}
								>
									<span>Profile {pct}% complete</span>
									<Box component="span" sx={{ color: DESK.mint }}>
										{identity.completionHint ??
											(pct >= 100 ? 'All done' : pct >= 80 ? 'Almost done' : 'Keep going')}
									</Box>
								</Box>
								<Box sx={{ height: 6, borderRadius: '9999px', bgcolor: '#FFFFFF2E' }}>
									<Box
										sx={{
											width: `${pct}%`,
											height: '100%',
											borderRadius: '9999px',
											bgcolor: DESK.mint,
										}}
									/>
								</Box>
							</Box>
						</Box>

						<Box
							component="nav"
							aria-label="Profile sections"
							sx={{
								bgcolor: DESK.raised,
								border: `1px solid ${DESK.line}`,
								borderRadius: '16px',
								p: '8px',
								display: 'flex',
								flexDirection: 'column',
								gap: '6px',
							}}
						>
							{groups.map((g) => (
								<Box
									key={g.title}
									sx={{
										display: 'flex',
										flexDirection: 'column',
										gap: '2px',
										pb: '4px',
										borderBottom: `1px solid ${DESK.lineSoft}`,
									}}
								>
									<Box
										component="span"
										sx={{
											p: '8px 12px 4px',
											fontSize: 11,
											fontWeight: 800,
											letterSpacing: '0.06em',
											color: DESK.muted,
										}}
									>
										{g.title}
									</Box>
									{g.items.map((n) => (
										<RailRow
											key={n.id}
											item={n}
											active={n.id === activeId}
											onSelect={handleSelect}
										/>
									))}
								</Box>
							))}
							{onLogout ? (
								<Box
									component="button"
									type="button"
									onClick={onLogout}
									sx={{
										display: 'flex',
										alignItems: 'center',
										gap: '12px',
										height: 48,
										px: '12px',
										border: 0,
										borderRadius: '12px',
										bgcolor: 'transparent',
										color: DESK.danger,
										fontFamily: 'inherit',
										fontSize: 14,
										fontWeight: 700,
										cursor: 'pointer',
										'&:hover': { bgcolor: DESK.dangerSoft },
									}}
								>
									<Box component="span" sx={{ width: 36, display: 'flex', justifyContent: 'center' }}>
										<DeskIcon d={PROFILE_ICONS.logout} size={18} />
									</Box>
									Log out
								</Box>
							) : null}
						</Box>
					</Box>

					<Box
						component="main"
						sx={{
							display: showDetail ? 'flex' : 'none',
							flexGrow: 1,
							minWidth: 0,
							width: '100%',
							flexDirection: 'column',
							gap: '18px',
							...PROFILE_FIELD_SX,
						}}
					>
						<Box sx={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
							{/* the back arrow sits next to the title; the page it goes to is its accessible name */}
							<Box sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
								{phoneBack ? (
									<Box
										component="button"
										type="button"
										onClick={phoneBack.onClick}
										aria-label={`Back to ${phoneBack.label}`}
										title={phoneBack.label}
										sx={{
											flexShrink: 0,
											display: 'inline-flex',
											alignItems: 'center',
											justifyContent: 'center',
											p: 0,
											border: 0,
											bgcolor: 'transparent',
											color: DESK.primary,
											cursor: 'pointer',
											'&:hover': { color: DESK.ink },
										}}
									>
										<ArrowBack />
									</Box>
								) : null}
								<Box
									component="h1"
									sx={{
										m: 0,
										fontSize: { xs: 22, md: 26 },
										lineHeight: { xs: '28px', md: '32px' },
										fontWeight: 800,
										letterSpacing: '-0.01em',
									}}
								>
									{title}
								</Box>
							</Box>
							{subtitle ? (
								<Box component="p" sx={{ m: 0, fontSize: 14, color: DESK.muted }}>
									{subtitle}
								</Box>
							) : null}
						</Box>
						{children}
					</Box>
				</Box>
			</Box>
		</Box>
	)
}
