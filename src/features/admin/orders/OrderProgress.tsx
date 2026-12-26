// src/features/admin/orders/OrderProgress.tsx
//
// The steps of an order, left to right, with when each was reached.
import { Box } from '@mui/material'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { stampText } from './orderFormat'
import type { OrderDetail } from './types'

export default function OrderProgress({ order }: { order: OrderDetail }) {
	return (
		<Box component="ol" sx={{ m: 0, p: 0, listStyle: 'none', display: 'flex', overflowX: 'auto' }}>
			{order.timeline.map((step, i) => {
				const done = step.state === 'done'
				const current = step.state === 'current'
				return (
					<Box component="li" key={step.key} sx={{ flex: '1 1 0', minWidth: 96 }}>
						<Box sx={{ display: 'flex', alignItems: 'center' }}>
							<Box
								sx={{
									width: 22,
									height: 22,
									flexShrink: 0,
									borderRadius: '999px',
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									bgcolor: done ? DESK.success : DESK.raised,
									color: DESK.raised,
									border: `2px solid ${done ? DESK.success : current ? DESK.warning : DESK.lineChoice}`,
								}}
							>
								{done && <DeskIcon d={DESK_ICONS.check} size={13} strokeWidth={3} />}
							</Box>
							{i < order.timeline.length - 1 && (
								<Box sx={{ flex: 1, height: 2, bgcolor: done ? DESK.success : DESK.line }} />
							)}
						</Box>
						<Box sx={{ pr: '10px', mt: '8px' }}>
							<Box sx={{ fontSize: 13, fontWeight: 800, color: done || current ? DESK.ink : DESK.faint }}>
								{step.title}
							</Box>
							<Box sx={{ fontSize: 12, color: DESK.muted }}>
								{step.at ? stampText(step.at) : current ? 'Waiting' : '—'}
							</Box>
						</Box>
					</Box>
				)
			})}
		</Box>
	)
}
