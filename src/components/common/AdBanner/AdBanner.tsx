// One advertisement as patients see it: its picture, or its colour, with the title, description and button on top.
// Used by the pages that show ads and by the admin preview, so both look the same. The mobile app draws it the same way.
import { Box } from '@mui/material'
import { DESK } from '../../../styles/deskTokens'
import { AD_TONES, type AdTone } from './adTones'

interface AdBannerProps {
	title: string
	description?: string | null
	cta?: string | null
	tag?: string | null
	tone?: AdTone | null
	imageUrl?: string | null
	height?: number
	/** Without it the banner is a picture of itself (a preview, a thumbnail). */
	onClick?: () => void
}

export default function AdBanner({
	title,
	description,
	cta,
	tag,
	tone,
	imageUrl,
	height = 150,
	onClick,
}: AdBannerProps) {
	const [from, to] = AD_TONES[tone ?? 'ink']
	return (
		<Box
			component={onClick ? 'button' : 'div'}
			type={onClick ? 'button' : undefined}
			onClick={onClick}
			sx={{
				position: 'relative',
				overflow: 'hidden',
				width: '100%',
				minHeight: height,
				boxSizing: 'border-box',
				display: 'flex',
				flexDirection: 'column',
				justifyContent: 'center',
				alignItems: 'flex-start',
				gap: '4px',
				p: '16px 20px',
				border: 0,
				borderRadius: '14px',
				textAlign: 'left',
				fontFamily: 'inherit',
				color: DESK.ink,
				cursor: onClick ? 'pointer' : 'default',
				background: imageUrl ? DESK.line : `linear-gradient(135deg, ${from}, ${to})`,
				'&:focus-visible': { outline: `2px solid ${DESK.primary}`, outlineOffset: 2 },
			}}
		>
			{imageUrl ? (
				<>
					<Box
						component="img"
						src={imageUrl}
						alt=""
						sx={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }}
					/>
					{/* keeps the words readable on any picture */}
					<Box
						aria-hidden
						sx={{
							position: 'absolute',
							inset: 0,
							background:
								'linear-gradient(90deg, rgba(255,255,255,0.92), rgba(255,255,255,0.55) 60%, rgba(255,255,255,0))',
						}}
					/>
				</>
			) : (
				<Box
					aria-hidden
					sx={{
						position: 'absolute',
						right: -36,
						top: -48,
						width: 180,
						height: 180,
						borderRadius: '50%',
						bgcolor: 'rgba(255,255,255,0.35)',
					}}
				/>
			)}
			{tag && (
				<Box component="span" sx={{ position: 'relative', fontSize: 11, fontWeight: 800 }}>
					{tag}
				</Box>
			)}
			<Box
				component="span"
				sx={{ position: 'relative', maxWidth: '72%', fontSize: 18, lineHeight: 1.2, fontWeight: 800 }}
			>
				{title}
			</Box>
			{description && (
				<Box
					component="span"
					sx={{ position: 'relative', maxWidth: '72%', fontSize: 13, lineHeight: 1.35, color: '#3D5054' }}
				>
					{description}
				</Box>
			)}
			{cta && (
				<Box
					component="span"
					sx={{
						position: 'relative',
						mt: '4px',
						height: 28,
						px: '14px',
						display: 'inline-flex',
						alignItems: 'center',
						borderRadius: '9999px',
						bgcolor: DESK.ink,
						color: DESK.raised,
						fontSize: 12,
						fontWeight: 800,
					}}
				>
					{cta}
				</Box>
			)}
		</Box>
	)
}
