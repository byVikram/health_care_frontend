// src/features/lab/components/LabBrowseHero.tsx
//
// The dark band at the top of the browse page: breadcrumb, title, the free-collection line, the search box and the four trust tiles.
import { Box } from '@mui/material'
import { Link } from 'react-router-dom'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { ROUTES } from '../../../constants/routes'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import HeroSearchBox from '../../dashboard/HeroSearchBox'

const TRUCK = 'M3 6h11v10H3zM14 9h4l3 3v4h-7M7 19a2 2 0 1 0 0-.01M17 19a2 2 0 1 0 0-.01'
const REPORT = 'M6 3h9l4 4v14H6zM14 3v5h5M9 13h6M9 17h4'

const TRUST = [
	{ icon: DESK_ICONS.home, label: 'Free home collection' },
	{ icon: DESK_ICONS.shield, label: 'NABL-accredited labs' },
	{ icon: DESK_ICONS.user, label: 'Trained phlebotomists' },
	{ icon: REPORT, label: 'Reports in 24–48 hrs' },
]

interface LabBrowseHeroProps {
	search: string
	onSearch: (value: string) => void
}

export default function LabBrowseHero({ search, onSearch }: LabBrowseHeroProps) {
	return (
		<Box
			component="section"
			sx={{
				position: 'relative',
				// Above the sticky filter/cart cards below, and not clipped, so the search dropdown can overlay them.
				zIndex: 5,
				color: '#FFFFFF',
				bgcolor: DESK.primary,
			}}
		>
			<Box
				sx={{
					maxWidth: 1240,
					mx: 'auto',
					px: '24px',
					boxSizing: 'border-box',
					pt: '28px',
					pb: '30px',
					display: 'flex',
					alignItems: 'flex-end',
					gap: '40px',
				}}
			>
				<Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '10px' }}>
					<Box component="nav" aria-label="Breadcrumb" sx={{ fontSize: 13, color: DESK.mint }}>
						<Box
							component={Link}
							to={ROUTES.PORTAL.HOME}
							sx={{ color: DESK.mint, fontWeight: 700, textDecoration: 'none' }}
						>
							Home
						</Box>{' '}
						/{' '}
						<Box component="span" sx={{ color: '#FFFFFF' }}>
							Lab tests
						</Box>
					</Box>
					<Box
						component="h1"
						sx={{ m: 0, fontSize: 36, lineHeight: '44px', fontWeight: 800, letterSpacing: '-0.02em' }}
					>
						Lab tests &amp; health packages
					</Box>
					<Box
						component="span"
						sx={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: 15, color: DESK.mintText }}
					>
						<Box component="span" sx={{ display: 'flex', color: DESK.mint }}>
							<DeskIcon d={TRUCK} size={18} />
						</Box>
						Free home sample collection · Pick a day and time that suits you
					</Box>
					<Box sx={{ mt: '8px', width: 680, maxWidth: '100%' }}>
						<HeroSearchBox
							query={search}
							onQueryChange={onSearch}
							onSubmit={() => onSearch(search)}
							onPickItem={onSearch}
							mode="lab"
							placeholder="Search tests, packages or health concerns, e.g. thyroid, HbA1c, vitamin D"
						/>
					</Box>
				</Box>
				<Box
					sx={{
						flexShrink: 0,
						display: { xs: 'none', lg: 'grid' },
						gridTemplateColumns: '1fr 1fr',
						gap: '10px',
					}}
				>
					{TRUST.map((t) => (
						<Box
							key={t.label}
							component="span"
							sx={{
								width: 190,
								p: '12px 14px',
								boxSizing: 'border-box',
								borderRadius: '14px',
								bgcolor: '#FFFFFF14',
								border: '1px solid #FFFFFF26',
								display: 'flex',
								alignItems: 'center',
								gap: '10px',
								fontSize: 13,
								fontWeight: 700,
							}}
						>
							<Box component="span" sx={{ display: 'flex', color: DESK.mint }}>
								<DeskIcon d={t.icon} size={20} />
							</Box>
							{t.label}
						</Box>
					))}
				</Box>
			</Box>
		</Box>
	)
}
