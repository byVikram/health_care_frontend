// src/features/admin/verification/consoleStyles.ts
//
// Sizes the verification screens share, as drawn in the Super admin design.
import { DESK } from '../../../styles/deskTokens'

export const CARD = { bgcolor: DESK.raised, border: `1px solid ${DESK.line}`, borderRadius: '16px' } as const

/** A plain button: `height` and colours are given by the caller. */
export const BUTTON = {
	fontFamily: 'inherit',
	borderRadius: '10px',
	border: `1px solid ${DESK.lineStrong}`,
	bgcolor: DESK.raised,
	color: DESK.ink,
	display: 'inline-flex',
	alignItems: 'center',
	justifyContent: 'center',
	gap: '8px',
	cursor: 'pointer',
	textDecoration: 'none',
	whiteSpace: 'nowrap',
	'&:disabled': { cursor: 'default' },
} as const

export const CAPS = { fontSize: 12, fontWeight: 800, letterSpacing: '0.04em', color: DESK.muted } as const
