// src/features/admin/ancillary-visits/Escalations.tsx
//
// What someone should step into now, the worst first.
import { Box } from '@mui/material'
import { DESK } from '../../../styles/deskTokens'
import { shortId } from '../shared/people/peopleFormat'
import { BUTTON, CARD } from '../verification/consoleStyles'
import type { Escalation } from './types'

export default function Escalations({ items, onOpen }: { items: Escalation[]; onOpen: (visitId: string) => void }) {
	return (
		<Box sx={{ ...CARD, p: '14px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
			<Box component="h2" sx={{ m: 0, fontSize: 16, fontWeight: 800 }}>
				Escalations
			</Box>
			{items.length === 0 && <Box sx={{ fontSize: 13, color: DESK.muted }}>Nothing needs you right now.</Box>}
			{items.map((item) => {
				const danger = item.tone === 'danger'
				return (
					<Box
						key={`${item.kind}-${item.visit_id}`}
						sx={{
							p: '12px',
							borderRadius: '12px',
							bgcolor: danger ? DESK.dangerSoft : DESK.warningSoft,
						}}
					>
						<Box sx={{ fontSize: 13, fontWeight: 800, color: danger ? DESK.danger : DESK.warning }}>
							{item.title} · {shortId(item.booking_id)}
						</Box>
						<Box sx={{ m: '4px 0 10px', fontSize: 13, color: DESK.inkSoft }}>{item.text}</Box>
						<Box
							component="button"
							type="button"
							onClick={() => onOpen(item.visit_id)}
							sx={{ ...BUTTON, height: 32, px: '12px', fontSize: 13, fontWeight: 700 }}
						>
							Open visit
						</Box>
					</Box>
				)
			})}
		</Box>
	)
}
