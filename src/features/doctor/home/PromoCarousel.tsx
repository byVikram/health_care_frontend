// src/features/doctor/home/PromoCarousel.tsx
//
// The patient dashboard's promo cards (DashboardPageV2: Video consult, Care at home, Full body checkup) as a horizontally scrolling row
// with a round "next" arrow, under "Needs your action". The cards' text is fixed copy, like on the patient dashboard.
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Box } from '@mui/material'
import ChevronRightIcon from '@mui/icons-material/ChevronRight'
import VideocamOutlinedIcon from '@mui/icons-material/VideocamOutlined'
import VaccinesOutlinedIcon from '@mui/icons-material/VaccinesOutlined'
import AssignmentOutlinedIcon from '@mui/icons-material/AssignmentOutlined'
import { ROUTES } from '../../../constants/routes'
import { DESK } from '../../../styles/deskTokens'

interface Promo {
	key: string
	bg: string
	ink: string
	eyebrow: string
	live?: boolean
	title: string
	sub: string
	cta: string
	ctaBg: string
	ctaHover: string
	icon: ReactNode
	to: string
}

const PROMOS: Promo[] = [
	{
		key: 'video',
		bg: '#DCE8FB',
		ink: '#2F5FBF',
		eyebrow: 'VIDEO CONSULT',
		live: true,
		title: 'Talk to a doctor in about 60 seconds',
		sub: 'No waiting room',
		cta: 'Start a video consult',
		ctaBg: '#2860B0',
		ctaHover: '#1F4F95',
		icon: <VideocamOutlinedIcon />,
		to: `${ROUTES.DOCTORS.SEARCH}?consultation_type=video`,
	},
	{
		key: 'care',
		bg: '#ECE6F7',
		ink: '#6B4FB3',
		eyebrow: 'CARE AT HOME',
		title: 'A nurse at your door in about 15 min',
		sub: 'Injections, dressing, IV',
		cta: 'Book now',
		ctaBg: '#6B4FB3',
		ctaHover: '#573D96',
		icon: <VaccinesOutlinedIcon />,
		to: ROUTES.NURSING.HOME,
	},
	{
		key: 'checkup',
		bg: '#E3F2F1',
		ink: '#2B6F71',
		eyebrow: 'LAB TESTS AT HOME',
		title: 'Full body checkup at home',
		sub: 'Reports in 24 hrs · Free sample pickup',
		cta: 'Book now',
		ctaBg: '#2B6F71',
		ctaHover: '#245C5E',
		icon: <AssignmentOutlinedIcon />,
		to: ROUTES.LAB.HOME,
	},
]

export default function PromoCarousel() {
	const navigate = useNavigate()
	const rail = useRef<HTMLDivElement>(null)
	const [canNext, setCanNext] = useState(false)

	const update = () => {
		const el = rail.current
		if (el) setCanNext(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
	}
	useEffect(() => {
		update()
		window.addEventListener('resize', update)
		return () => window.removeEventListener('resize', update)
	}, [])

	return (
		<Box role="region" aria-roledescription="carousel" aria-label="Offers" sx={{ position: 'relative', minWidth: 0 }}>
			<Box
				ref={rail}
				onScroll={update}
				sx={{
					display: 'flex',
					gap: '12px',
					overflowX: 'auto',
					scrollSnapType: 'x mandatory',
					scrollbarWidth: 'none',
					'&::-webkit-scrollbar': { display: 'none' },
				}}
			>
				{PROMOS.map((p) => (
					<Box
						key={p.key}
						sx={{
							position: 'relative',
							flex: '0 0 100%',
							minHeight: 236,
							boxSizing: 'border-box',
							scrollSnapAlign: 'start',
							display: 'flex',
							flexDirection: 'column',
							p: '24px',
							borderRadius: '20px',
							bgcolor: p.bg,
						}}
					>
						<Box
							sx={{
								position: 'absolute',
								top: 18,
								right: 18,
								width: 44,
								height: 44,
								borderRadius: '50%',
								bgcolor: '#fff',
								color: p.ink,
								display: 'flex',
								alignItems: 'center',
								justifyContent: 'center',
								'& svg': { fontSize: 22 },
							}}
						>
							{p.icon}
						</Box>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
							{p.live ? <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#2E9E5B' }} /> : null}
							<Box sx={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', color: p.ink }}>{p.eyebrow}</Box>
						</Box>
						<Box sx={{ mt: '10px', maxWidth: 220, fontSize: 21, lineHeight: '27px', fontWeight: 800, color: DESK.ink }}>
							{p.title}
						</Box>
						<Box sx={{ mt: '8px', fontSize: 13, color: DESK.muted }}>{p.sub}</Box>
						<Box sx={{ mt: 'auto', pt: '16px' }}>
							<Box
								component="button"
								type="button"
								onClick={() => navigate(p.to)}
								sx={{
									height: 42,
									px: '24px',
									border: 0,
									borderRadius: '10px',
									bgcolor: p.ctaBg,
									color: '#fff',
									fontFamily: 'inherit',
									fontSize: 14,
									fontWeight: 800,
									cursor: 'pointer',
									'&:hover': { bgcolor: p.ctaHover },
								}}
							>
								{p.cta}
							</Box>
						</Box>
					</Box>
				))}
			</Box>
			{canNext ? (
				<Box
					component="button"
					type="button"
					aria-label="Next"
					onClick={() => rail.current?.scrollBy({ left: rail.current.clientWidth, behavior: 'smooth' })}
					sx={{
						position: 'absolute',
						right: 8,
						top: '50%',
						width: 30,
						height: 30,
						p: 0,
						borderRadius: '50%',
						border: `1px solid ${DESK.line}`,
						bgcolor: DESK.raised,
						boxShadow: '0 2px 10px #12373E10',
						color: DESK.ink,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						cursor: 'pointer',
					}}
				>
					<ChevronRightIcon sx={{ fontSize: 18 }} />
				</Box>
			) : null}
		</Box>
	)
}
