// src/features/admin/dashboard/insights/ShareRows.tsx
//
// A short list of "label … number" with a bar under each for its share.
import { Box } from '@mui/material'
import { DESK } from '../../../../styles/deskTokens'

interface ShareRowsProps {
	rows: { label: string; value: string; share: number }[]
	color?: string
}

export default function ShareRows({ rows, color = DESK.primary }: ShareRowsProps) {
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
			{rows.map((row) => (
				<Box key={row.label}>
					<Box sx={{ display: 'flex', justifyContent: 'space-between', gap: '8px', fontSize: 13 }}>
						<span>{row.label}</span>
						<b>{row.value}</b>
					</Box>
					<Box sx={{ height: 6, mt: '4px', borderRadius: '999px', bgcolor: DESK.chip, overflow: 'hidden' }}>
						<Box sx={{ height: '100%', width: `${row.share}%`, bgcolor: color, borderRadius: '999px' }} />
					</Box>
				</Box>
			))}
		</Box>
	)
}
