// src/components/common/Tabs/FolderTabs.tsx
//
// Tabs that sit on top of the card they switch ("Weekly hours" / "Special days" on Availability): the chosen tab is white with the card's
// border and joins the card below it, the others are grey. Each tab can have a small icon. Put it directly above the card.
import { Box } from '@mui/material'
import DeskIcon from '../Icon/DeskIcon'
import { DESK } from '../../../styles/deskTokens'
import type { TabOption } from './UnderlineTabs'

/** Radius of the smooth inward curves where the chosen tab meets the card under it. */
const FILLET = 24

/** One of the two curves: white outside a circle centred on the corner away from the tab, with the card's border on the arc. */
const fillet = (side: 'left' | 'right') => ({
	content: '""',
	position: 'absolute' as const,
	bottom: 0,
	[side]: `-${FILLET}px`,
	width: FILLET,
	height: FILLET,
	pointerEvents: 'none' as const,
	background: `radial-gradient(circle at ${side === 'left' ? '0 0' : '100% 0'}, transparent ${FILLET - 0.5}px, ${DESK.raised} ${FILLET}px)`,
})

export interface FolderTabOption<T extends string = string> extends TabOption<T> {
	/** SVG path of a small icon (24x24). */
	icon?: string
}

interface FolderTabsProps<T extends string> {
	value: T
	options: FolderTabOption<T>[]
	onChange: (value: T) => void
	ariaLabel?: string
}

export default function FolderTabs<T extends string>({ value, options, onChange, ariaLabel }: FolderTabsProps<T>) {
	return (
		<Box
			role="tablist"
			aria-label={ariaLabel}
			sx={{ display: 'flex', gap: `${FILLET + 4}px`, alignItems: 'flex-end', pl: `${FILLET + 8}px` }}
		>
			{options.map((option) => {
				const on = option.value === value
				return (
					<Box
						key={option.value}
						component="button"
						type="button"
						role="tab"
						aria-selected={on}
						onClick={() => onChange(option.value)}
						sx={{
							position: 'relative',
							// the chosen tab covers the top border of the card under it, so the two read as one piece
							zIndex: on ? 1 : 0,
							mb: on ? '-1px' : 0,
							height: on ? 46 : 42,
							px: '30px',
							display: 'inline-flex',
							alignItems: 'center',
							gap: '8px',
							border: 'none',
							borderRadius: `${FILLET}px ${FILLET}px 0 0`,
							outline: 'none',
							bgcolor: on ? DESK.raised : DESK.segmentTrack,
							color: on ? DESK.ink : DESK.muted,
							fontFamily: 'inherit',
							fontSize: 14,
							fontWeight: on ? 800 : 700,
							cursor: 'pointer',
							...(on ? { '&::before': fillet('left'), '&::after': fillet('right') } : {}),
							'&:hover': { color: DESK.ink },
							'&:focus-visible': { boxShadow: `inset 0 0 0 2px ${DESK.primary}` },
						}}
					>
						{option.icon ? <DeskIcon d={option.icon} size={16} /> : null}
						{option.label}
					</Box>
				)
			})}
		</Box>
	)
}
