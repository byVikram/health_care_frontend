// src/features/doctor/home/homeStyles.ts
//
// The white card every block of Doctor Dashboard V2 sits in.
import { DESK } from '../../../styles/deskTokens'

export const cardSx = {
	bgcolor: DESK.raised,
	border: `1px solid ${DESK.line}`,
	borderRadius: '20px',
	boxShadow: '0 1px 2px #12373E0A',
} as const

/** The box around a row's main button (Check in / Start consult / ...): every one is this wide, and the button inside fills it (a <button> does not stretch by itself). */
export const mainButtonBoxSx = {
	// Phone: the box shares the row with its neighbours and the button fills it; from `sm` up it is 170px wide.
	width: { xs: 'auto', sm: 170 },
	flex: { xs: '1 1 0', sm: '0 0 auto' },
	minWidth: 0,
	'& > button, & > a': { width: '100%', boxSizing: 'border-box' },
} as const
