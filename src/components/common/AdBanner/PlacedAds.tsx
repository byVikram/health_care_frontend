// The ads showing in one of the four patient places. Draws nothing when there are none or they cannot be loaded.
// Several ads sit side by side and scroll; one ad fills the width.
import { Box, type SxProps, type Theme } from '@mui/material'
import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAds, trackAdMetric, trackImpression, type Ad, type AdPlacement } from '../../../services/adService'
import { DESK } from '../../../styles/deskTokens'
import AdBanner from './AdBanner'

interface PlacedAdsProps {
	placement: AdPlacement
	height?: number
	/** One above another, for a narrow side column. */
	stacked?: boolean
	sx?: SxProps<Theme>
}

export default function PlacedAds({ placement, height, stacked = false, sx }: PlacedAdsProps) {
	const navigate = useNavigate()
	const [ads, setAds] = useState<Ad[]>([])

	useEffect(() => {
		let stale = false
		const load = async () => {
			try {
				const found = await getAds(placement)
				if (stale) return
				setAds(found)
				found.forEach((ad) => trackImpression(ad.public_id))
			} catch {
				// the page is complete without ads
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [placement])

	if (!ads.length) return null

	const open = (ad: Ad) => {
		trackAdMetric(ad.public_id, 'click').catch(() => undefined)
		const link = ad.link ?? ''
		if (/^https?:\/\//i.test(link)) window.open(link, '_blank', 'noopener,noreferrer')
		else if (link.startsWith('/') && !link.startsWith('//')) navigate(link)
	}

	return (
		<Box
			component="section"
			aria-label="Sponsored"
			sx={[
				{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 },
				...(Array.isArray(sx) ? sx : [sx]),
			]}
		>
			<Box sx={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', color: DESK.muted }}>SPONSORED</Box>
			<Box
				sx={{
					display: 'flex',
					flexDirection: stacked ? 'column' : 'row',
					gap: '12px',
					...(stacked ? {} : { overflowX: 'auto', scrollSnapType: 'x mandatory' }),
				}}
			>
				{ads.map((ad) => (
					<Box
						key={ad.public_id}
						sx={{
							scrollSnapAlign: 'start',
							flex: stacked ? 'none' : ads.length === 1 ? '1 0 100%' : '1 0 min(100%, 420px)',
						}}
					>
						<AdBanner
							title={ad.title}
							description={ad.subtitle}
							cta={ad.cta_label}
							tag={ad.tag}
							tone={ad.tone}
							imageUrl={ad.image_url}
							height={height}
							onClick={() => open(ad)}
						/>
					</Box>
				))}
			</Box>
		</Box>
	)
}
