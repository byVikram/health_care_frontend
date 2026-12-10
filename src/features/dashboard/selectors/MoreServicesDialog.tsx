// src/features/dashboard/selectors/MoreServicesDialog.tsx
//
// "More" of the V2 landing page: the allied-health services (acupuncture, ayurveda, homeopathy), in the same pop-up look as the care-at-home one.
// None of them has a booking flow on the web yet, so a card only closes the pop-up and says "Coming soon" (the old AlliedSelectorModal did the same).
import { useEffect, useState } from 'react'
import { Box, Typography } from '@mui/material'
import ArrowForwardIcon from '@mui/icons-material/ArrowForward'

import { fetchConfig } from '../../nursing/nursingService'

import acupunctureIcon from '../../../assets/allied-health/acupuncture.png'
import ayurvedaIcon from '../../../assets/allied-health/ayurveda.png'
import homeopathyIcon from '../../../assets/allied-health/homeopathy.png'
import PopupShell from './PopupShell'

const C = { teal: '#2B6F71', dark: '#12373E', muted: '#6B7F84', soft: '#F3F8F8' }

const SERVICES = [
	{ key: 'acupuncture', label: 'Acupuncture', sub: 'Pain, stress & sleep', icon: acupunctureIcon, bg: '#E3F1EE' },
	{ key: 'ayurveda', label: 'Ayurveda', sub: 'Herbal care & therapies', icon: ayurvedaIcon, bg: '#EEF2D9' },
	{ key: 'homeopathy', label: 'Homeopathy', sub: 'Gentle remedies for all ages', icon: homeopathyIcon, bg: '#FDEBD6' },
]

interface Props {
	open: boolean
	onClose: () => void
	origin?: DOMRect | null
}

export default function MoreServicesDialog({ open, onClose, origin = null }: Props) {
	const [helpline, setHelpline] = useState<string | null>(null)
	useEffect(() => {
		if (!open) return
		let active = true
		const run = async () => {
			const config = await fetchConfig()
			if (active) setHelpline(config?.helpline ?? null)
		}
		void run()
		return () => {
			active = false
		}
	}, [open])

	return (
		<PopupShell
			open={open}
			onClose={onClose}
			origin={origin}
			maxWidth={640}
			title="Which allied health service do you need?"
			subtitle="Traditional and holistic care from certified practitioners"
		>
			<Box sx={{ mt: 2.25, display: 'grid', gridTemplateColumns: { xs: 'repeat(2, 1fr)', sm: 'repeat(3, 1fr)' }, gap: 2 }}>
				{SERVICES.map((s) => (
					<Box
						key={s.key}
						component="button"
						type="button"
						onClick={onClose}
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
							'&:focus-visible': { outline: '2px solid #2B6F71', outlineOffset: 2 },
							'&:hover .more-img, &:focus-visible .more-img': { transform: 'scale(1.08)' },
							'@media (prefers-reduced-motion: reduce)': { transition: 'none' },
						}}
					>
						<Box sx={{ borderRadius: '14px', overflow: 'hidden', aspectRatio: '1 / 0.85', bgcolor: s.bg, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
							<Box className="more-img" component="img" src={s.icon} alt="" sx={{ width: '62%', height: '62%', objectFit: 'contain', transition: 'transform .4s ease' }} />
						</Box>
						<Typography sx={{ mt: 1.25, fontSize: 14, fontWeight: 800, color: C.dark, lineHeight: 1.25 }}>{s.label}</Typography>
						<Typography sx={{ mt: 0.25, fontSize: 11, color: C.muted, lineHeight: 1.35 }}>{s.sub}</Typography>
						<Typography sx={{ mt: 0.9, fontSize: 11, fontWeight: 800, color: C.muted }}>Coming soon</Typography>
					</Box>
				))}
			</Box>

			<Box sx={{ mt: 2.25, display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 1, bgcolor: C.soft, borderRadius: '10px', px: 2, py: 1.25 }}>
				<Typography sx={{ fontSize: 11.5, color: C.muted }}>Certified practitioners · Clinic or home visits</Typography>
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
