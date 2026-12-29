// Pieces of the patient ICU pages: the teal header band, the ambulance banner and the "call" action.
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import DeskButton from '../../../components/common/Button/DeskButton'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { PAGE_WIDTH } from './patientShared'

export function TealHero({ children }: { children: ReactNode }) {
	return (
		<Box
			component="section"
			sx={{
				position: 'relative',
				overflow: 'hidden',
				background: 'linear-gradient(135deg, #1F7F75 0%, #16665F 60%, #125751 100%)',
				color: DESK.raised,
				'&::after': {
					content: '""',
					position: 'absolute',
					top: -140,
					right: -60,
					width: 420,
					height: 420,
					borderRadius: '50%',
					border: '1px solid #FFFFFF1F',
					pointerEvents: 'none',
				},
			}}
		>
			<Box sx={{ ...PAGE_WIDTH, position: 'relative', zIndex: 1, py: '24px' }}>{children}</Box>
		</Box>
	)
}

export function AmbulanceBanner() {
	return (
		<Box
			sx={{
				display: 'flex',
				flexWrap: 'wrap',
				alignItems: 'center',
				gap: '12px',
				p: '14px 18px',
				borderRadius: '14px',
				bgcolor: DESK.dangerSoft,
				border: `1px solid ${DESK.dangerLine}`,
			}}
		>
			<Box sx={{ flexGrow: 1 }}>
				<Box component="b" sx={{ color: DESK.danger }}>
					Life-threatening emergency?
				</Box>{' '}
				Call an ambulance first, then look for a bed.
			</Box>
			<Box
				component="a"
				href="tel:108"
				sx={{
					display: 'inline-flex',
					alignItems: 'center',
					gap: '8px',
					px: '18px',
					py: '11px',
					borderRadius: '10px',
					bgcolor: DESK.danger,
					color: DESK.raised,
					fontWeight: 800,
					fontSize: 14,
					textDecoration: 'none',
				}}
			>
				<DeskIcon d={DESK_ICONS.phone} size={16} /> Call 108
			</Box>
		</Box>
	)
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry: () => void }) {
	return (
		<Box sx={{ textAlign: 'center', py: '40px' }}>
			<Box sx={{ mb: '14px' }}>{message}</Box>
			<DeskButton label="Try again" fullWidth={false} onClick={onRetry} />
		</Box>
	)
}
