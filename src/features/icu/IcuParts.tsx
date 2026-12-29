// The pieces the partner and patient ICU pages share: the white card, the Available / Few left / Full pill and the hospital icon.
import { Box, type SxProps, type Theme } from '@mui/material'
import type { ReactNode } from 'react'
import DeskIcon from '../../components/common/Icon/DeskIcon'
import { DESK } from '../../styles/deskTokens'
import { bedLevel } from './icuFormat'

export function Card({ children, sx }: { children: ReactNode; sx?: SxProps<Theme> }) {
	return (
		<Box
			component="section"
			sx={[
				{
					bgcolor: DESK.raised,
					border: `1px solid ${DESK.lineSoft}`,
					borderRadius: '16px',
					p: '20px',
					boxShadow: '0 1px 2px #12373E0F, 0 8px 20px -12px #12373E26',
					minWidth: 0,
				},
				...(Array.isArray(sx) ? sx : [sx]),
			]}
		>
			{children}
		</Box>
	)
}

export function CardTitle({ children }: { children: ReactNode }) {
	return (
		<Box component="h2" sx={{ m: 0, fontSize: 17, fontWeight: 800, color: DESK.ink }}>
			{children}
		</Box>
	)
}

export function Pill({ bg, fg, children }: { bg: string; fg: string; children: ReactNode }) {
	return (
		<Box
			component="span"
			sx={{
				display: 'inline-flex',
				alignItems: 'center',
				gap: '6px',
				px: '10px',
				py: '4px',
				borderRadius: '8px',
				bgcolor: bg,
				color: fg,
				fontSize: 12,
				fontWeight: 800,
				whiteSpace: 'nowrap',
			}}
		>
			{children}
		</Box>
	)
}

export function LevelPill({ free }: { free: number }) {
	const level = bedLevel(free)
	return (
		<Pill bg={level.bg} fg={level.fg}>
			{level.label}
		</Pill>
	)
}

// a hospital building: roof, cross and door
const HOSPITAL_PATH = 'M5 21V9l7-6 7 6v12M3 21h18M12 8v5M9.5 10.5h5M9.5 21v-4.5h5V21'

export function HospitalIcon({ bg, fg, size = 72 }: { bg: string; fg: string; size?: number }) {
	return (
		<Box
			aria-hidden
			sx={{
				width: size,
				height: size,
				flexShrink: 0,
				borderRadius: '14px',
				bgcolor: bg,
				color: fg,
				display: 'flex',
				alignItems: 'center',
				justifyContent: 'center',
			}}
		>
			<DeskIcon d={HOSPITAL_PATH} size={Math.round(size * 0.42)} />
		</Box>
	)
}
