// src/components/common/StatusPill/StatusPill.tsx
//
// The small coloured status chip of the desktop lists ("Confirmed", "Nurse assigned", "Not arrived · 1h 30m late"). The tone says the
// colours (DESK_TONES); `bg` / `fg` override them for a one-off colour.
import { Box } from '@mui/material'
import { DESK_TONES, type DeskTone } from '../../../styles/deskTokens'

interface StatusPillProps {
	label: string
	tone?: DeskTone
	bg?: string
	fg?: string
	/** A fixed width in px: the label is centred and every chip of a list lines up. */
	width?: number
	/** 'md' is the admin console's larger chip. */
	size?: 'sm' | 'md'
}

export default function StatusPill({ label, tone = 'done', bg, fg, width, size = 'sm' }: StatusPillProps) {
	const colours = DESK_TONES[tone]
	return (
		<Box
			component="span"
			title={label}
			sx={{
				flexShrink: 0,
				height: size === 'md' ? 24 : 22,
				px: '8px',
				borderRadius: size === 'md' ? '8px' : '6px',
				fontSize: size === 'md' ? 12 : 11,
				fontWeight: size === 'md' ? 700 : 800,
				display: 'inline-flex',
				alignItems: 'center',
				justifyContent: width ? 'center' : undefined,
				width: width ? `${width}px` : undefined,
				boxSizing: 'border-box',
				whiteSpace: 'nowrap',
				overflow: width ? 'hidden' : undefined,
				textOverflow: width ? 'ellipsis' : undefined,
				bgcolor: bg ?? colours.bg,
				color: fg ?? colours.fg,
			}}
		>
			{label}
		</Box>
	)
}
