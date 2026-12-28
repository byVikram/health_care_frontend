// src/features/admin/dashboard/Panel.tsx
//
// A white block of the dashboard: its heading, a word on the right, and what it holds.
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import { DESK } from '../../../styles/deskTokens'
import { RAISED } from '../shared/people/RecordParts'
import { CARD } from '../verification/consoleStyles'

export default function Panel({
	title,
	caption,
	children,
}: {
	title: string
	caption?: ReactNode
	children: ReactNode
}) {
	return (
		<Box
			component="section"
			sx={{ ...CARD, boxShadow: RAISED, p: '16px', display: 'flex', flexDirection: 'column', gap: '12px' }}
		>
			<Box
				sx={{
					display: 'flex',
					flexWrap: 'wrap',
					justifyContent: 'space-between',
					alignItems: 'baseline',
					gap: '8px',
				}}
			>
				<Box component="h2" sx={{ m: 0, fontSize: 16, fontWeight: 800 }}>
					{title}
				</Box>
				{caption && <Box sx={{ fontSize: 13, color: DESK.muted }}>{caption}</Box>}
			</Box>
			{children}
		</Box>
	)
}
