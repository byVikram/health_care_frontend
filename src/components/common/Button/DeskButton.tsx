// src/components/common/Button/DeskButton.tsx
//
// The buttons of the desktop designs: teal (primary), white with a grey outline (secondary), white with a red outline (danger) and solid red
// (destructive: the confirm button of a cancel window), in three heights. Renders a link when given `href` (Get directions, View report).
import { Box, CircularProgress } from '@mui/material'
import type { MouseEvent, ReactNode } from 'react'
import DeskIcon from '../Icon/DeskIcon'
import { DESK } from '../../../styles/deskTokens'

export type DeskButtonKind = 'primary' | 'secondary' | 'danger' | 'destructive' | 'info'

interface DeskButtonProps {
	label: string
	kind?: DeskButtonKind
	/** 'lg' 42px (detail panel), 'md' 38px (cards), 'sm' 36px (list rows). */
	size?: 'lg' | 'md' | 'sm'
	/** SVG path of a leading icon (DESK_ICONS). */
	icon?: string
	/** A square button with only the icon; `label` becomes its spoken name and tooltip. Needs `icon`. */
	iconOnly?: boolean
	onClick?: (event: MouseEvent<HTMLElement>) => void
	href?: string
	/** Opens the link in a new tab. */
	external?: boolean
	loading?: boolean
	disabled?: boolean
	fullWidth?: boolean
	/** Takes the keyboard focus when it appears (the safe button of a cancel window). */
	autoFocus?: boolean
	children?: ReactNode
}

const HEIGHT = { lg: 42, md: 38, sm: 36 } as const

const PALETTE: Record<DeskButtonKind, { bg: string; fg: string; border: string }> = {
	primary: { bg: DESK.primary, fg: '#FFFFFF', border: DESK.primary },
	info: { bg: DESK.info, fg: '#FFFFFF', border: DESK.info },
	secondary: { bg: DESK.raised, fg: DESK.ink, border: DESK.lineStrong },
	danger: { bg: DESK.raised, fg: DESK.danger, border: DESK.dangerLine },
	destructive: { bg: DESK.danger, fg: '#FFFFFF', border: DESK.danger },
}

export default function DeskButton({
	label,
	kind = 'secondary',
	size = 'lg',
	icon,
	iconOnly = false,
	onClick,
	href,
	external = false,
	loading = false,
	disabled = false,
	fullWidth = true,
	autoFocus = false,
}: DeskButtonProps) {
	const palette = PALETTE[kind]
	const square = iconOnly && !!icon
	const sx = {
		height: HEIGHT[size],
		...(square ? { width: HEIGHT[size], flexShrink: 0, px: 0 } : { px: size === 'lg' ? '14px' : '16px' }),
		borderRadius: '10px',
		border: `1px solid ${palette.border}`,
		bgcolor: palette.bg,
		color: palette.fg,
		fontFamily: 'inherit',
		fontSize: size === 'sm' ? 13 : 14,
		fontWeight: 800,
		display: fullWidth ? 'flex' : 'inline-flex',
		alignItems: 'center',
		justifyContent: 'center',
		gap: '6px',
		textDecoration: 'none',
		whiteSpace: 'nowrap',
		cursor: disabled || loading ? 'default' : 'pointer',
		opacity: disabled ? 0.55 : 1,
		'&:hover': { color: palette.fg, filter: disabled ? 'none' : 'brightness(0.97)' },
	} as const
	const content = loading ? (
		<CircularProgress size={16} thickness={5} sx={{ color: 'inherit' }} />
	) : (
		<>
			{icon ? <DeskIcon d={icon} size={square ? 18 : size === 'sm' ? 14 : 15} strokeWidth={2.4} /> : null}
			{square ? null : label}
		</>
	)
	if (href && !disabled) {
		return (
			<Box
				component="a"
				href={href}
				target={external ? '_blank' : undefined}
				rel={external ? 'noopener noreferrer' : undefined}
				aria-label={square ? label : undefined}
				title={square ? label : undefined}
				sx={sx}
			>
				{content}
			</Box>
		)
	}
	return (
		<Box
			component="button"
			type="button"
			onClick={disabled || loading ? undefined : onClick}
			autoFocus={autoFocus || undefined}
			aria-disabled={disabled || undefined}
			aria-label={square ? label : undefined}
			title={square ? label : undefined}
			sx={sx}
		>
			{content}
		</Box>
	)
}
