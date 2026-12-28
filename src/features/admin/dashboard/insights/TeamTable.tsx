// src/features/admin/dashboard/insights/TeamTable.tsx
//
// "Team performance": what each admin got through in the period, and the applications still with them. Only a verification
// officer's work belongs to one person, so only theirs can be "sent back" or still "open"; the others show a dash.
import { Box } from '@mui/material'
import { useState } from 'react'
import AvatarTile from '../../../../components/common/Avatar/AvatarTile'
import SegmentTabs from '../../../../components/common/Tabs/SegmentTabs'
import { DESK } from '../../../../styles/deskTokens'
import { initialsOf } from '../../verification/verificationFormat'
import Panel from '../Panel'
import type { TeamMember } from '../types'
import { count, percent } from './format'

type Group = 'all' | NonNullable<TeamMember['group']>

const GROUPS: { value: Group; label: string }[] = [
	{ value: 'all', label: 'All' },
	{ value: 'verification', label: 'Verification' },
	{ value: 'moderation', label: 'Moderation' },
	{ value: 'operations', label: 'Operations' },
]
const COLUMNS = ['Admin', 'Role', 'Handled', 'Sent back or reversed', 'Open now']
const CELL = { p: '10px 8px', textAlign: 'left', verticalAlign: 'middle' } as const
const NOTE = { fontSize: 12, color: DESK.muted } as const

export default function TeamTable({ team, period }: { team: TeamMember[]; period: string }) {
	const [group, setGroup] = useState<Group>('all')
	const rows = group === 'all' ? team : team.filter((member) => member.group === group)

	return (
		<Panel title="Team performance" caption={`Decisions and changes made · ${period}`}>
			<Box sx={{ display: 'flex' }}>
				<SegmentTabs ariaLabel="Role" value={group} onChange={setGroup} options={GROUPS} />
			</Box>
			<Box sx={{ overflowX: 'auto' }}>
				<Box component="table" sx={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
					<thead>
						<tr>
							{COLUMNS.map((column) => (
								<Box component="th" key={column} sx={{ ...CELL, ...NOTE, fontWeight: 700 }}>
									{column}
								</Box>
							))}
						</tr>
					</thead>
					<tbody>
						{rows.map((member) => (
							<Box component="tr" key={member.id} sx={{ borderTop: `1px solid ${DESK.lineSoft}` }}>
								<Box component="td" sx={CELL}>
									<Box sx={{ display: 'inline-flex', alignItems: 'center', gap: '8px' }}>
										<AvatarTile initials={initialsOf(member.name)} size={28} radius="round" />
										<b>{member.name}</b>
									</Box>
								</Box>
								<Box component="td" sx={CELL}>
									{member.role}
								</Box>
								<Box component="td" sx={CELL}>
									<b>{count(member.handled)}</b>{' '}
									<Box component="span" sx={NOTE}>
										{member.unit}
									</Box>
								</Box>
								<Box component="td" sx={CELL}>
									{member.sent_back === null ? (
										'—'
									) : (
										<>
											<b>{count(member.sent_back)}</b>
											<Box sx={NOTE}>
												{member.handled
													? `${percent(member.sent_back, member.handled)}% · `
													: ''}
												sent back for re-upload
											</Box>
										</>
									)}
								</Box>
								<Box component="td" sx={CELL}>
									{member.open === null ? (
										'—'
									) : (
										<>
											<b>{count(member.open)}</b>
											<Box
												sx={{
													fontSize: 12,
													fontWeight: 700,
													color: member.overdue ? DESK.danger : DESK.success,
												}}
											>
												{member.overdue
													? `${count(member.overdue)} waiting over ${member.overdue_hours} hrs`
													: 'On track'}
											</Box>
										</>
									)}
								</Box>
							</Box>
						))}
					</tbody>
				</Box>
			</Box>
			{rows.length === 0 && <Box sx={NOTE}>Nobody to show for this role.</Box>}
		</Panel>
	)
}
