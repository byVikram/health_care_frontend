// src/components/common/StatTile/StatTile.tsx
//
// A count at the top of a page (label, number, a line under it). With `onClick` it is a button that filters the list below.
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import { DESK } from '../../../styles/deskTokens'

interface StatTileProps {
	label: string
	value: ReactNode
	/** The line under the number. */
	note?: ReactNode
	/** Its colour (DESK.danger for something waiting too long). */
	noteColor?: string
	onClick?: () => void
	/** The list is filtered by this tile. */
	selected?: boolean
}

export default function StatTile({
	label,
	value,
	note,
	noteColor = DESK.muted,
	onClick,
	selected = false,
}: StatTileProps) {
	return (
		<Box
			component={onClick ? 'button' : 'div'}
			type={onClick ? 'button' : undefined}
			aria-pressed={onClick ? selected : undefined}
			onClick={onClick}
			sx={{
				flex: 1,
				minWidth: 160,
				p: '16px 18px',
				borderRadius: '16px',
				background: 'linear-gradient(160deg, #FFFFFF 0%, #F4F6F6 100%)',
				border: `1px solid ${selected ? DESK.primary : '#E6ECEC'}`,
				boxShadow: 'inset 0 1px 0 #FFFFFF, 0 1px 2px #12373E14, 0 16px 32px -12px #12373E33',
				color: DESK.ink,
				textAlign: 'left',
				fontFamily: 'inherit',
				display: 'flex',
				flexDirection: 'column',
				gap: '2px',
				cursor: onClick ? 'pointer' : 'default',
			}}
		>
			<Box component="span" sx={{ fontSize: 13, fontWeight: 600, color: DESK.muted }}>
				{label}
			</Box>
			<Box component="span" sx={{ fontSize: 28, lineHeight: '34px', fontWeight: 800 }}>
				{value}
			</Box>
			{note && (
				<Box component="span" sx={{ fontSize: 12, fontWeight: 700, color: noteColor }}>
					{note}
				</Box>
			)}
		</Box>
	)
}
