// src/components/common/BrowseHero/BrowseHero.tsx
//
// The light header band of the patient browse pages (Lab tests, home-care services, Radiology): breadcrumb, title, one-line promise, the search
// (passed in as `search`, normally HeroSearchBox variant="hero") and four trust tiles on the right.
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import DeskIcon from '../Icon/DeskIcon'
import { ROUTES } from '../../../constants/routes'
import { DESK } from '../../../styles/deskTokens'

export interface BrowseHeroTrust {
	/** SVG path (a DESK_ICONS value). */
	icon: string
	label: string
}

interface BrowseHeroProps {
	/** Last crumb after "Home /". */
	crumb: string
	title: string
	subtitle?: ReactNode
	/** The search box. */
	search: ReactNode
	trust?: BrowseHeroTrust[]
}

export default function BrowseHero({ crumb, title, subtitle, search, trust }: BrowseHeroProps) {
	return (
		<Box
			component="section"
			sx={{
				position: 'relative',
				// Above the sticky cards below and not clipped, so the search dropdown can overlay them.
				zIndex: 5,
				color: DESK.ink,
				background: 'linear-gradient(135deg, #E6F1F0 0%, #F1F7F7 60%, #F5F8F8 100%)',
				borderBottom: `1px solid ${DESK.lineSoft}`,
				overflowX: 'clip',
				'&::after': {
					content: '""',
					position: 'absolute',
					top: -120,
					right: -90,
					width: 360,
					height: 360,
					borderRadius: '50%',
					bgcolor: '#2B6F7114',
					pointerEvents: 'none',
				},
			}}
		>
			<Box
				sx={{
					position: 'relative',
					zIndex: 1,
					maxWidth: 1240,
					mx: 'auto',
					px: '24px',
					boxSizing: 'border-box',
					pt: '22px',
					pb: '24px',
					display: 'flex',
					alignItems: 'center',
					gap: '40px',
				}}
			>
				<Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
					<Box component="nav" aria-label="Breadcrumb" sx={{ fontSize: 12.5, color: DESK.muted }}>
						<Box
							component={Link}
							to={ROUTES.PORTAL.HOME}
							sx={{ color: DESK.muted, fontWeight: 500, textDecoration: 'none', '&:hover': { color: DESK.primary } }}
						>
							Home
						</Box>{' '}
						/{' '}
						<Box component="span" sx={{ color: DESK.ink, fontWeight: 600 }}>
							{crumb}
						</Box>
					</Box>
					<Box
						component="h1"
						sx={{
							m: 0,
							fontSize: { xs: 26, md: 32 },
							lineHeight: 1.2,
							fontWeight: 800,
							letterSpacing: '-0.02em',
							color: DESK.ink,
						}}
					>
						{title}
					</Box>
					{subtitle ? (
						<Box component="span" sx={{ fontSize: 14, color: DESK.inkSoft, maxWidth: 680 }}>
							{subtitle}
						</Box>
					) : null}
					<Box sx={{ mt: '10px', width: 680, maxWidth: '100%' }}>{search}</Box>
				</Box>

				{trust?.length ? (
					<Box
						sx={{
							flexShrink: 0,
							display: { xs: 'none', lg: 'grid' },
							gridTemplateColumns: '1fr 1fr',
							gap: '12px',
						}}
					>
						{trust.map((t) => (
							<Box
								key={t.label}
								component="span"
								sx={{
									width: 220,
									minHeight: 48,
									p: '10px 14px',
									boxSizing: 'border-box',
									borderRadius: '14px',
									bgcolor: '#FFFFFFB3',
									border: `1px solid ${DESK.lineSoft}`,
									display: 'flex',
									alignItems: 'center',
									gap: '10px',
									fontSize: 12.5,
									lineHeight: 1.3,
									fontWeight: 700,
									color: DESK.ink,
								}}
							>
								<Box
									component="span"
									sx={{
										width: 32,
										height: 32,
										flexShrink: 0,
										borderRadius: '9px',
										bgcolor: DESK.primary,
										color: '#FFFFFF',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
									}}
								>
									<DeskIcon d={t.icon} size={17} />
								</Box>
								{t.label}
							</Box>
						))}
					</Box>
				) : null}
			</Box>
		</Box>
	)
}
