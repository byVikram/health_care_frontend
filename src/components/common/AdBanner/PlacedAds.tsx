// The ads showing in one of the patient places. Draws nothing when there are none or they cannot be loaded.
// Across a page, several ads sit side by side and scroll; one ad fills the width. In a narrow side column (`stacked`) they are a
// carousel: one ad at a time that changes by itself, with dots.
import { Box, type SxProps, type Theme } from '@mui/material'
import { useCallback, useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAds, trackAdMetric, trackImpression, type Ad, type AdPlacement } from '../../../services/adService'
import { DESK } from '../../../styles/deskTokens'
import DashboardCarousel from '../Carousel/DashboardCarousel'
import AdBanner from './AdBanner'

interface PlacedAdsProps {
	placement: AdPlacement
	height?: number
	/** A narrow side column: the ads take turns in one carousel instead of sitting side by side. */
	stacked?: boolean
	sx?: SxProps<Theme>
}

export default function PlacedAds({ placement, height, stacked = false, sx }: PlacedAdsProps) {
	const navigate = useNavigate()
	const [ads, setAds] = useState<Ad[]>([])
	// A carousel counts an ad once per page load, and only when it was really in front of the person: on screen, in a visible tab.
	const [node, setNode] = useState<HTMLElement | null>(null)
	const [onScreen, setOnScreen] = useState(false)
	const [tabVisible, setTabVisible] = useState(() => document.visibilityState === 'visible')
	const [shown, setShown] = useState(0)
	const counted = useRef(new Set<string>())
	const trackRef = useRef<HTMLDivElement>(null)
	const [hovered, setHovered] = useState(false)

	useEffect(() => {
		let stale = false
		const load = async () => {
			try {
				const found = await getAds(placement)
				if (stale) return
				setAds(found)
				// A carousel counts each ad when it comes on show (below); a row shows them all at once.
				if (!stacked) found.forEach((ad) => trackImpression(ad.public_id))
			} catch {
				// the page is complete without ads
			}
		}
		load()
		return () => {
			stale = true
		}
	}, [placement, stacked])

	useEffect(() => {
		if (!node) return
		const watcher = new IntersectionObserver(([entry]) => setOnScreen(entry.isIntersecting), { threshold: 0.5 })
		watcher.observe(node)
		return () => watcher.disconnect()
	}, [node])

	useEffect(() => {
		const onChange = () => setTabVisible(document.visibilityState === 'visible')
		document.addEventListener('visibilitychange', onChange)
		return () => document.removeEventListener('visibilitychange', onChange)
	}, [])

	useEffect(() => {
		if (!stacked || !onScreen || !tabVisible) return
		const ad = ads[shown]
		if (!ad || counted.current.has(ad.public_id)) return
		counted.current.add(ad.public_id)
		trackImpression(ad.public_id)
	}, [stacked, onScreen, tabVisible, shown, ads])

	// Row carousel: move one ad along, wrapping to the first after the last.
	const slide = useCallback((dir: 1 | -1) => {
		const el = trackRef.current
		if (!el || el.children.length < 2) return
		const step = (el.children[1] as HTMLElement).offsetLeft - (el.children[0] as HTMLElement).offsetLeft
		const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 4
		if (dir === 1 && atEnd) el.scrollTo({ left: 0, behavior: 'smooth' })
		else el.scrollBy({ left: dir * step, behavior: 'smooth' })
	}, [])

	useEffect(() => {
		if (stacked || hovered || ads.length < 2) return
		if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
		const id = setInterval(() => slide(1), 4500)
		return () => clearInterval(id)
	}, [stacked, hovered, ads.length, slide])

	if (!ads.length) return null

	const open = (ad: Ad) => {
		trackAdMetric(ad.public_id, 'click').catch(() => undefined)
		const link = ad.link ?? ''
		if (/^https?:\/\//i.test(link)) window.open(link, '_blank', 'noopener,noreferrer')
		else if (link.startsWith('/') && !link.startsWith('//')) navigate(link)
	}

	const banner = (ad: Ad) => (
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
	)

	return (
		<Box
			component="section"
			ref={setNode}
			aria-label="Sponsored"
			sx={[
				{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 },
				...(Array.isArray(sx) ? sx : [sx]),
			]}
		>
			<Box sx={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.08em', color: DESK.muted }}>SPONSORED</Box>
			{stacked ? (
				<DashboardCarousel
					ariaLabel="Sponsored"
					height={height ?? 150}
					radius={14}
					autoPlay
					autoPlayInterval={4500}
					pauseOnHover={false}
					onSlideChange={setShown}
					slides={ads.map((ad) => (
						<Box key={ad.public_id} sx={{ height: '100%', '& > *': { height: '100%' } }}>
							{banner(ad)}
						</Box>
					))}
				/>
			) : (
				<Box sx={{ position: 'relative' }}>
					<Box
						ref={trackRef}
						onMouseEnter={() => setHovered(true)}
						onMouseLeave={() => setHovered(false)}
						sx={{
							display: 'flex',
							flexDirection: 'row',
							gap: '12px',
							overflowX: 'auto',
							scrollSnapType: 'x mandatory',
							scrollbarWidth: 'none',
							'&::-webkit-scrollbar': { display: 'none' },
						}}
					>
						{ads.map((ad) => (
							<Box
								key={ad.public_id}
								sx={{
									scrollSnapAlign: 'start',
									flex: ads.length === 1 ? '1 0 100%' : '1 0 min(100%, 420px)',
								}}
							>
								{banner(ad)}
							</Box>
						))}
					</Box>
					{ads.length > 1 && (
						<Box
							component="button"
							type="button"
							aria-label="Next ad"
							onClick={() => slide(1)}
							sx={{
								position: 'absolute',
								right: 8,
								top: '50%',
								transform: 'translateY(-50%)',
								width: 36,
								height: 36,
								borderRadius: '50%',
								border: 0,
								bgcolor: '#fff',
								color: DESK.ink,
								fontSize: 22,
								lineHeight: 1,
								cursor: 'pointer',
								boxShadow: '0 2px 10px #12373E33',
							}}
						>
							›
						</Box>
					)}
				</Box>
			)}
		</Box>
	)
}
