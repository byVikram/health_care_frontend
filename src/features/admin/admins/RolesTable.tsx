// The "Roles & permissions" tab: a read-only grid of which role opens which part of the console.
import { Box } from '@mui/material'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { ADMIN_ROLE_NAMES } from '../../../constants/constants'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { CARD } from '../verification/consoleStyles'
import { AREA_NAMES, AREAS, canUse, TABLE_ROLES } from './roles'

const CELL = { p: '12px 14px', borderBottom: `1px solid ${DESK.lineSoft}`, textAlign: 'center' } as const

export default function RolesTable() {
	return (
		<Box component="section" sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
			<Box component="p" sx={{ m: 0, fontSize: 14, color: DESK.muted }}>
				What each role can open. A change of role takes effect at once: the admin is signed out.
			</Box>
			<Box sx={{ ...CARD, overflowX: 'auto' }}>
				<Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
					<thead>
						<tr>
							<Box
								component="th"
								scope="col"
								sx={{ ...CELL, textAlign: 'left', fontSize: 12, color: DESK.muted }}
							>
								Role
							</Box>
							{AREAS.map((area) => (
								<Box
									key={area}
									component="th"
									scope="col"
									sx={{ ...CELL, fontSize: 12, color: DESK.muted }}
								>
									{AREA_NAMES[area]}
								</Box>
							))}
						</tr>
					</thead>
					<tbody>
						{TABLE_ROLES.map((role) => (
							<tr key={role}>
								<Box
									component="th"
									scope="row"
									sx={{ ...CELL, textAlign: 'left', whiteSpace: 'nowrap' }}
								>
									{ADMIN_ROLE_NAMES[role]}
								</Box>
								{AREAS.map((area) => (
									<Box key={area} component="td" sx={CELL}>
										{canUse(role, area) ? (
											<Box
												component="span"
												role="img"
												aria-label="Allowed"
												sx={{ color: DESK.success }}
											>
												<DeskIcon d={DESK_ICONS.check} size={18} strokeWidth={2.6} />
											</Box>
										) : (
											<Box component="span" aria-label="Not allowed" sx={{ color: DESK.fainter }}>
												—
											</Box>
										)}
									</Box>
								))}
							</tr>
						))}
					</tbody>
				</Box>
			</Box>
		</Box>
	)
}
