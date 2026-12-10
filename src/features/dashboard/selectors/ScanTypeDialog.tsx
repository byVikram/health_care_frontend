// src/features/dashboard/selectors/ScanTypeDialog.tsx
//
// "What type of scan are you looking for?": the radiology pop-up of the V2 landing page (design: "Home — radiology pop-up"): one picture card per scan
// group, then a strip with the care-advisor link. Same scan groups, images and links as ScanTypeSelectorModal; the look and the grow-from-the-tile
// motion are new (PopupShell). The design's "From ₹ price" has no data behind it yet (scan types carry no price), so it is left out, never invented.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Alert, Box, Skeleton, Typography } from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'

import { ROUTES } from '../../../constants/routes'
import { getScanTypes, type ScanType } from '../../radiology/radiologyService'
import { fetchConfig } from '../../nursing/nursingService'
import nursingImg from '../../../assets/care-at-home/nursing-care.webp'
import homeCareImg from '../../../assets/care-at-home/home-care.webp'
import rehabImg from '../../../assets/care-at-home/rehab-care.webp'
import physioImg from '../../../assets/care-at-home/physiotherapy.webp'
import equipmentImg from '../../../assets/care-at-home/medical-equipment.webp'
import PopupShell from './PopupShell'
import { groupScanTypes, type GroupedScanType } from './ScanTypeSelectorModal'

const C = { teal: '#2B6F71', dark: '#12373E', muted: '#6B7F84', soft: '#F3F8F8' }

// the five pictures of the care-at-home pop-up, one per card in order (as asked: the scan cards share them)
const PICTURES = [nursingImg, homeCareImg, rehabImg, physioImg, equipmentImg]

// what each group is for
const GROUP_SUB: Record<string, string> = {
	mri: 'Brain, spine & joints',
	ct: 'Head, chest & abdomen',
	xray: 'Bones, chest & dental',
	ultrasound: 'Abdomen, pregnancy & more',
	other: 'Book a scan',
}

interface Card {
	key: string
	label: string
	sub: string
	cta: string
	onClick: () => void
}

interface Props {
	open: boolean
	onClose: () => void
	origin?: DOMRect | null
}

export default function ScanTypeDialog({ open, onClose, origin = null }: Props) {
	const navigate = useNavigate()
	const [scanTypes, setScanTypes] = useState<ScanType[]>([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)
	const [helpline, setHelpline] = useState<string | null>(null)

	useEffect(() => {
		if (!open) return
		let active = true
		const load = async () => {
			setLoading(true)
			setError(null)
			try {
				const [res, config] = await Promise.all([getScanTypes(), fetchConfig()])
				if (!active) return
				if (res.success && res.data) setScanTypes(res.data)
				setHelpline(config?.helpline ?? null)
			} catch {
				// ApiService already toasted; this line is the pop-up's own message
				if (active) setError('Failed to load scan types. Please try again.')
			} finally {
				if (active) setLoading(false)
			}
		}
		void load()
		return () => {
			active = false
		}
	}, [open])

	const select = (g: GroupedScanType) => {
		const rep = g.scanTypes[0]
		if (!rep) return
		onClose()
		navigate(`${ROUTES.RADIOLOGY.SEARCH}?scan_type_id=${rep.id}&scan_type_name=${encodeURIComponent(g.label)}`)
	}

	const cards: Card[] = [
		...groupScanTypes(scanTypes).map((g) => ({
			key: g.groupKey,
			label: g.label,
			sub: GROUP_SUB[g.groupKey] ?? GROUP_SUB.other,
			cta: 'Explore',
			onClick: () => select(g),
		})),
		{
			key: 'all',
			label: 'All Scans',
			sub: 'Browse every scan & package',
			cta: 'View all scans',
			onClick: () => {
				onClose()
				navigate(ROUTES.RADIOLOGY.SEARCH)
			},
		},
	]

	return (
		<PopupShell
			open={open}
			onClose={onClose}
			origin={origin}
			maxWidth={1000}
			title="What type of scan are you looking for?"
			subtitle="Book a scan at a centre near you, with reports online"
		>
			{error ? (
				<Alert severity="error" sx={{ mt: 2.25, borderRadius: '10px' }}>
					{error}
				</Alert>
			) : (
				<Box
					sx={{
						mt: 2.25,
						display: 'grid',
						gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(5, 1fr)' },
						gap: { xs: 1.5, md: 2 },
					}}
				>
					{loading
						? Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} variant="rounded" height={190} />)
						: cards.map((c, i) => (
								<Box
									key={c.key}
									component="button"
									type="button"
									onClick={c.onClick}
									sx={{
										all: 'unset',
										boxSizing: 'border-box',
										cursor: 'pointer',
										textAlign: 'center',
										borderRadius: '16px',
										p: 0.75,
										pb: 1.25,
										transition: 'transform .22s ease, box-shadow .22s ease, background-color .22s ease',
										'&:hover, &:focus-visible': { transform: 'translateY(-5px)', bgcolor: C.soft, boxShadow: '0 12px 28px rgba(18,55,62,0.14)' },
										'&:focus-visible': { outline: `2px solid ${C.teal}`, outlineOffset: 2 },
										'&:hover .scan-img, &:focus-visible .scan-img': { transform: 'scale(1.07)' },
										'&:hover .scan-go, &:focus-visible .scan-go': { transform: 'translateX(3px)' },
										'@media (prefers-reduced-motion: reduce)': { transition: 'none' },
									}}
								>
									<Box sx={{ borderRadius: '14px', overflow: 'hidden', aspectRatio: '3 / 3.45', bgcolor: '#E8EFF4' }}>
										<Box
											className="scan-img"
											component="img"
											src={PICTURES[i % PICTURES.length]}
											alt=""
											loading="lazy"
											sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform .5s ease' }}
										/>
									</Box>
									<Typography sx={{ mt: 1.25, fontSize: 14, fontWeight: 800, color: C.dark, lineHeight: 1.25 }}>{c.label}</Typography>
									<Typography sx={{ mt: 0.25, fontSize: 11, color: C.muted, lineHeight: 1.35 }}>{c.sub}</Typography>
									<Box sx={{ mt: 0.9, display: 'inline-flex', alignItems: 'center', gap: 0.4, fontSize: 11, fontWeight: 800, color: C.teal }}>
										{c.cta}
										<ArrowForwardIcon className="scan-go" sx={{ fontSize: 12, transition: 'transform .2s' }} />
									</Box>
								</Box>
							))}
				</Box>
			)}

			<Box
				sx={{
					mt: 2.25,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'space-between',
					flexWrap: 'wrap',
					gap: 1,
					bgcolor: C.soft,
					borderRadius: '10px',
					px: 2,
					py: 1.25,
				}}
			>
				<Typography sx={{ fontSize: 11.5, color: C.muted }}>NABL-accredited centres · Reports on the app</Typography>
				{helpline && (
					<Box
						component="a"
						href={`tel:${helpline.replace(/\s+/g, '')}`}
						sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontSize: 11.5, fontWeight: 800, color: C.teal, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
					>
						Not sure which scan? Talk to a care advisor
						<ArrowForwardIcon sx={{ fontSize: 12 }} />
					</Box>
				)}
			</Box>
		</PopupShell>
	)
}
