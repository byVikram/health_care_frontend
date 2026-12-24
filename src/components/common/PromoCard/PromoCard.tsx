// src/components/common/PromoCard/PromoCard.tsx
//
// One advert card in the patient dashboard's style (eyebrow, big title, a line of detail, buttons, a round icon). Used as a slide of the
// lab and care browse pages' offers carousel. `tone` picks the colours; `feature` is the larger first card (a soft circle and an icon tile
// at the bottom right, an optional "UP TO x% OFF" badge and a price beside the button).
import type { ReactNode } from 'react'
import { Box } from '@mui/material'

export type PromoTone = 'teal' | 'lilac' | 'blue' | 'peach'

const TONES: Record<PromoTone, { bg: string; ink: string; blob: string; cta: string; ctaHover: string; ghostBorder: string }> = {
	teal: { bg: '#E3F2F1', ink: '#2B6F71', blob: '#CDE7E5', cta: '#2B6F71', ctaHover: '#245C5E', ghostBorder: '#B7D8D6' },
	lilac: { bg: '#ECE6F7', ink: '#6B4FB3', blob: '#E0D7F2', cta: '#6B4FB3', ctaHover: '#573D96', ghostBorder: '#CBBDE8' },
	blue: { bg: '#DCE8FB', ink: '#2F5FBF', blob: '#CBDCF6', cta: '#2860B0', ctaHover: '#1F4F95', ghostBorder: '#B3C8EE' },
	peach: { bg: '#FDE8DC', ink: '#B5622E', blob: '#F9D8C3', cta: '#C2662F', ctaHover: '#A4531F', ghostBorder: '#F0C4A8' },
}

interface PromoAction {
	label: string
	onClick?: () => void
	/** A link target (e.g. `tel:`), used instead of onClick. */
	href?: string
	/** The quieter outlined button beside the main one. */
	ghost?: boolean
}

interface PromoCardProps {
	tone: PromoTone
	eyebrow: string
	/** A green dot before the eyebrow (live service). */
	live?: boolean
	/** The small orange badge above the title, feature card only. */
	badge?: string
	title: string
	sub?: string
	actions: PromoAction[]
	icon: ReactNode
	feature?: boolean
	/** Price shown beside the buttons, with the struck-through MRP under it, feature card only. */
	price?: string
	mrp?: string
}

export default function PromoCard({
	tone,
	eyebrow,
	live,
	badge,
	title,
	sub,
	actions,
	icon,
	feature,
	price,
	mrp,
}: PromoCardProps) {
	const t = TONES[tone]
	return (
		<Box
			sx={{
				position: 'relative',
				overflow: 'hidden',
				width: '100%',
				height: '100%',
				boxSizing: 'border-box',
				display: 'flex',
				flexDirection: 'column',
				p: '14px 20px',
				bgcolor: t.bg,
				color: '#1B2A33',
			}}
		>
			{feature ? (
				<>
					<Box
						sx={{
							position: 'absolute',
							right: -40,
							bottom: -90,
							width: 230,
							height: 230,
							borderRadius: '50%',
							bgcolor: t.blob,
						}}
					/>
					<Box
						sx={{
							position: 'absolute',
							right: 24,
							bottom: 18,
							width: 52,
							height: 52,
							borderRadius: '14px',
							bgcolor: '#fff',
							color: t.ink,
							display: { xs: 'none', sm: 'flex' },
							alignItems: 'center',
							justifyContent: 'center',
							'& svg': { fontSize: 26 },
						}}
					>
						{icon}
					</Box>
				</>
			) : (
				<Box
					sx={{
						position: 'absolute',
						top: 12,
						right: 14,
						width: 38,
						height: 38,
						borderRadius: '50%',
						bgcolor: '#fff',
						color: t.ink,
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
						'& svg': { fontSize: 20 },
					}}
				>
					{icon}
				</Box>
			)}

			<Box sx={{ position: 'relative', display: 'flex', flexDirection: 'column', flexGrow: 1, minHeight: 0 }}>
				{badge ? (
					<Box
						component="span"
						sx={{
							alignSelf: 'flex-start',
							p: '3px 8px',
							borderRadius: '5px',
							bgcolor: '#FFF0E6',
							color: '#C65B16',
							fontSize: 10.5,
							fontWeight: 800,
						}}
					>
						{badge}
					</Box>
				) : (
					<Box sx={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
						{live ? <Box sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: '#2E9E5B' }} /> : null}
						<Box sx={{ fontSize: 11, fontWeight: 800, letterSpacing: '0.1em', color: t.ink }}>{eyebrow}</Box>
					</Box>
				)}
				<Box
					sx={{
						mt: badge ? '6px' : '4px',
						maxWidth: feature ? 'none' : 230,
						pr: feature ? 0 : '48px',
						fontSize: { xs: 16, sm: 18 },
						lineHeight: 1.2,
						fontWeight: 800,
						color: feature ? '#16363A' : '#1F2A44',
					}}
				>
					{title}
				</Box>
				{sub ? (
					<Box
						sx={{
							mt: '3px',
							fontSize: 12.5,
							color: feature ? t.ink : '#667085',
							overflow: 'hidden',
							textOverflow: 'ellipsis',
							whiteSpace: 'nowrap',
						}}
					>
						{sub}
					</Box>
				) : null}

				<Box sx={{ mt: 'auto', pt: '8px', display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
					{actions.map((a) => (
						<Box
							key={a.label}
							component={a.href ? 'a' : 'button'}
							{...(a.href ? { href: a.href } : { type: 'button', onClick: a.onClick })}
							sx={{
								height: 34,
								px: '18px',
								display: 'inline-flex',
								alignItems: 'center',
								border: a.ghost ? `1px solid ${t.ghostBorder}` : 0,
								borderRadius: '9px',
								bgcolor: a.ghost ? 'rgba(255,255,255,0.45)' : t.cta,
								color: a.ghost ? t.ink : '#fff',
								fontFamily: 'inherit',
								fontSize: 13,
								fontWeight: 800,
								textDecoration: 'none',
								cursor: 'pointer',
								'&:hover': { bgcolor: a.ghost ? 'rgba(255,255,255,0.7)' : t.ctaHover },
							}}
						>
							{a.label}
						</Box>
					))}
					{price ? (
						<Box sx={{ lineHeight: 1.1 }}>
							<Box sx={{ fontSize: 17, fontWeight: 800, color: '#16363A' }}>{price}</Box>
							{mrp ? (
								<Box sx={{ fontSize: 10.5, color: '#667085', textDecoration: 'line-through' }}>{mrp}</Box>
							) : null}
						</Box>
					) : null}
				</Box>
			</Box>
		</Box>
	)
}
