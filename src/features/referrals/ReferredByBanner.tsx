// src/features/referrals/ReferredByBanner.tsx
//
// Says who referred the patient to the doctor reading the page: "Referred by Dr. X" and, under it, the referring doctor's note (or a
// short line when there is none). Used where the receiving doctor works with the visit (the consultation page) and on the patient's
// booking page ("Referred by ..." for the referral being booked).
import { Box } from '@mui/material'
import SwapHorizIcon from '@mui/icons-material/SwapHoriz'
import { drName } from '../../services/referralService'
import { DESK } from '../../styles/deskTokens'

interface Props {
	/** The referring doctor's name, with or without "Dr.". */
	doctorName?: string | null
	/** The line under the title: the referring doctor's note, or a plain sentence. */
	subtitle?: string | null
}

export default function ReferredByBanner({ doctorName, subtitle }: Props) {
	return (
		<Box
			role="note"
			sx={{
				display: 'flex',
				alignItems: 'flex-start',
				gap: '10px',
				p: '10px 14px',
				mb: 2,
				borderRadius: '12px',
				bgcolor: DESK.primarySoft,
				color: DESK.ink,
			}}
		>
			<Box component="span" aria-hidden="true" sx={{ display: 'flex', color: DESK.primary, pt: '1px' }}>
				<SwapHorizIcon sx={{ fontSize: 20 }} />
			</Box>
			<Box sx={{ minWidth: 0 }}>
				<Box component="b" sx={{ display: 'block', fontSize: 14, lineHeight: '20px' }}>
					{`Referred by ${drName(doctorName)}`}
				</Box>
				{!!subtitle && (
					<Box
						component="span"
						sx={{ display: 'block', fontSize: 13, lineHeight: '18px', color: DESK.inkSoft }}
					>
						{subtitle}
					</Box>
				)}
			</Box>
		</Box>
	)
}
