// src/features/dashboard/selectors/CareAtHomeDialog.tsx
//
// The "Healthcare at home" pop-up of the V2 landing page (design: "Home — ancillary care pop-up"): one illustrated card per home-care service
// (nursing, home care, rehab, physiotherapy, medical equipment). A card opens that service's booking page (see careServices.ts).
// "From ₹x" is the cheapest starting price the backend lists for the service; it is left out while unknown, never invented.
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Box, Typography } from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'

import PopupShell from './PopupShell'
import { carePath, type CareServiceKey } from '../../nursing/careServices'
import { DEFAULT_POLICY, fetchCategories, fetchConfig } from '../../nursing/nursingService'
import homeCareImg from '../../../assets/care-at-home/home-care.webp'
import medicalEquipmentImg from '../../../assets/care-at-home/medical-equipment.webp'
import nursingCareImg from '../../../assets/care-at-home/nursing-care.webp'
import physiotherapyImg from '../../../assets/care-at-home/physiotherapy.webp'
import rehabCareImg from '../../../assets/care-at-home/rehab-care.webp'

const C = { teal: '#2B6F71', dark: '#12373E', muted: '#6B7F84', line: '#E3EBEC', soft: '#F3F8F8' }

const SERVICES: { key: CareServiceKey; label: string; sub: string; img: string }[] = [
	{ key: 'nursing-care', label: 'Nursing Care', sub: 'Injections, dressing, IV', img: nursingCareImg },
	{ key: 'home-care', label: 'Home Care', sub: 'Elder & patient attendants', img: homeCareImg },
	{ key: 'rehab-care', label: 'Rehab Care', sub: 'After surgery or stroke', img: rehabCareImg },
	{ key: 'physiotherapy', label: 'Physiotherapy', sub: 'Pain relief & mobility', img: physiotherapyImg },
	{ key: 'medical-equipment', label: 'Medical Equipment', sub: 'Rent or buy at home', img: medicalEquipmentImg },
]

const inr = (n: number) => `₹${n.toLocaleString('en-IN')}`

interface Props {
	open: boolean
	onClose: () => void
	/** The tile the pop-up grows out of (and shrinks back into). */
	origin?: DOMRect | null
}

export default function CareAtHomeDialog({ open, onClose, origin = null }: Props) {
	const navigate = useNavigate()
	const [prices, setPrices] = useState<Partial<Record<CareServiceKey, number>>>({})
	const [cancelHours, setCancelHours] = useState(DEFAULT_POLICY.cancelCutoffMinutes / 60)
	const [helpline, setHelpline] = useState<string | null>(null)

	// load once, the first time the pop-up opens
	const [loaded, setLoaded] = useState(false)
	useEffect(() => {
		if (!open || loaded) return
		let active = true
		const run = async () => {
			try {
				const [cats, config] = await Promise.all([
					Promise.all(SERVICES.map((s) => fetchCategories(s.key))),
					fetchConfig(),
				])
				if (!active) return
				const next: Partial<Record<CareServiceKey, number>> = {}
				SERVICES.forEach((s, i) => {
					const list = cats[i].map((c) => c.startingPrice).filter((p): p is number => p != null && p > 0)
					if (list.length) next[s.key] = Math.min(...list)
				})
				setPrices(next)
				if (config) {
					setCancelHours(config.policy.cancelCutoffMinutes / 60)
					setHelpline(config.helpline)
				}
				setLoaded(true)
			} catch {
				// the cards still work without prices
			}
		}
		void run()
		return () => {
			active = false
		}
	}, [open, loaded])

	const choose = (key: CareServiceKey) => {
		onClose()
		navigate(carePath(key, 'home'))
	}

	const hours = Number.isInteger(cancelHours) ? cancelHours : Math.round(cancelHours * 10) / 10

	return (
		<PopupShell open={open} onClose={onClose} origin={origin} title="Healthcare at home" subtitle="Verified professionals visit you at home">
			<Box
				sx={{
					mt: 2.25,
					display: 'grid',
					gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)', md: 'repeat(5, 1fr)' },
					gap: { xs: 1.5, md: 2 },
				}}
			>
				{SERVICES.map((s) => {
					const price = prices[s.key]
					return (
						<Box
							key={s.key}
							component="button"
							type="button"
							onClick={() => choose(s.key)}
							sx={{
								all: 'unset',
								boxSizing: 'border-box',
								cursor: 'pointer',
								textAlign: 'center',
								borderRadius: '16px',
								p: 0.75,
								pb: 1.25,
								transition: 'transform .22s ease, box-shadow .22s ease, background-color .22s ease',
								'&:hover, &:focus-visible': {
									transform: 'translateY(-5px)',
									bgcolor: C.soft,
									boxShadow: '0 12px 28px rgba(18,55,62,0.14)',
								},
								'&:focus-visible': { outline: `2px solid ${C.teal}`, outlineOffset: 2 },
								'&:hover .care-img, &:focus-visible .care-img': { transform: 'scale(1.06)' },
								'&:hover .care-go, &:focus-visible .care-go': { transform: 'translateX(3px)' },
								'@media (prefers-reduced-motion: reduce)': { transition: 'none' },
							}}
						>
							<Box sx={{ borderRadius: '14px', overflow: 'hidden', aspectRatio: '3 / 3.45', bgcolor: '#E8EFF4' }}>
								<Box
									className="care-img"
									component="img"
									src={s.img}
									alt=""
									loading="lazy"
									sx={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block', transition: 'transform .5s ease' }}
								/>
							</Box>
							<Typography sx={{ mt: 1.25, fontSize: 14, fontWeight: 800, color: C.dark, lineHeight: 1.25 }}>{s.label}</Typography>
							<Typography sx={{ mt: 0.25, fontSize: 11, color: C.muted, lineHeight: 1.35 }}>{s.sub}</Typography>
							<Box sx={{ mt: 0.9, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 1, fontSize: 11, minHeight: 16 }}>
								{price != null && (
									<>
										<Box component="span" sx={{ color: C.muted }}>
											From <Box component="b" sx={{ color: C.dark }}>{inr(price)}</Box>
										</Box>
										<Box component="span" sx={{ width: '1px', height: 11, bgcolor: C.line }} />
									</>
								)}
								<Box component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.4, color: C.teal, fontWeight: 800 }}>
									Explore
									<ArrowForwardIcon className="care-go" sx={{ fontSize: 12, transition: 'transform .2s' }} />
								</Box>
							</Box>
						</Box>
					)
				})}
			</Box>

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
				<Typography sx={{ fontSize: 11.5, color: C.muted }}>
					Background-verified professionals · Free cancellation up to {hours} {hours === 1 ? 'hr' : 'hrs'} before
				</Typography>
				{helpline && (
					<Box
						component="a"
						href={`tel:${helpline.replace(/\s+/g, '')}`}
						sx={{ display: 'inline-flex', alignItems: 'center', gap: 0.5, fontSize: 11.5, fontWeight: 800, color: C.teal, textDecoration: 'none', '&:hover': { textDecoration: 'underline' } }}
					>
						Not sure what you need? Talk to a care advisor
						<ArrowForwardIcon sx={{ fontSize: 12 }} />
					</Box>
				)}
			</Box>
		</PopupShell>
	)
}
