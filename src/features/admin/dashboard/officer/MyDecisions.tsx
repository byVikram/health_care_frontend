// src/features/admin/dashboard/officer/MyDecisions.tsx
import { Box } from '@mui/material'
import { Link } from 'react-router-dom'
import { ROUTES } from '../../../../constants/routes'
import StatusPill from '../../../../components/common/StatusPill/StatusPill'
import { DESK } from '../../../../styles/deskTokens'
import Panel from '../Panel'
import { decisionTime } from '../dashboardFormat'
import { OUTCOMES } from './outcomes'
import type { OfficerDashboard } from '../types'

export default function MyDecisions({ decisions }: { decisions: OfficerDashboard['recent'] }) {
	return (
		<Panel
			title="My recent decisions"
			caption={
				<Box
					component={Link}
					to={`${ROUTES.ADMIN.PROFILE}?tab=activity`}
					sx={{ fontWeight: 700, color: DESK.primary }}
				>
					My activity
				</Box>
			}
		>
			{decisions.length === 0 && (
				<Box sx={{ fontSize: 14, color: DESK.muted }}>You have not decided on any application yet.</Box>
			)}
			<Box>
				{decisions.map((decision, index) => (
					<Box
						key={decision.id}
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: '10px',
							py: '9px',
							borderTop: index ? `1px solid ${DESK.lineSoft}` : 0,
						}}
					>
						<StatusPill
							width={72}
							label={OUTCOMES[decision.outcome].label}
							bg={OUTCOMES[decision.outcome].bg}
							fg={OUTCOMES[decision.outcome].fg}
						/>
						<Box sx={{ flexGrow: 1, minWidth: 0 }}>
							<Box sx={{ fontSize: 13, fontWeight: 800 }}>{decision.name}</Box>
							<Box
								sx={{
									fontSize: 12,
									color: DESK.muted,
									whiteSpace: 'nowrap',
									overflow: 'hidden',
									textOverflow: 'ellipsis',
								}}
							>
								{decision.detail}
							</Box>
						</Box>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>{decisionTime(decision.at)}</Box>
					</Box>
				))}
			</Box>
		</Panel>
	)
}
