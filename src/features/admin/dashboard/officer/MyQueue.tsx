// src/features/admin/dashboard/officer/MyQueue.tsx
//
// "My queue": the officer's own applications, longest waiting first, split into theirs to review and the applicant's to fix.
import { Box } from '@mui/material'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import AvatarTile from '../../../../components/common/Avatar/AvatarTile'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import StatusPill from '../../../../components/common/StatusPill/StatusPill'
import UnderlineTabs from '../../../../components/common/Tabs/UnderlineTabs'
import { DESK, DESK_ICONS } from '../../../../styles/deskTokens'
import { RAISED } from '../../shared/people/RecordParts'
import { BUTTON, CARD } from '../../verification/consoleStyles'
import { agoText, initialsOf, waitingText } from '../../verification/verificationFormat'
import type { OfficerApplication } from '../types'
import { reviewPath } from './reviewPath'

type Tab = 'ready' | 'waiting'

const WORDS: Record<Tab, { empty: string; foot: string }> = {
	ready: {
		empty: 'Nothing to review. Pick up an unassigned application.',
		foot: 'Re-uploaded applications come back here automatically.',
	},
	waiting: {
		empty: 'No applications are waiting on applicants.',
		foot: 'These move back to Ready to review as soon as the applicant re-uploads.',
	},
}

const chipOf = (row: OfficerApplication) => {
	if (row.status === 'changes_requested') return { label: 'Waiting', bg: DESK.chip, fg: DESK.muted }
	if (row.reuploaded) return { label: 'Re-uploaded', bg: DESK.successSoft, fg: DESK.success }
	if (row.status === 'in_review') return { label: 'In review', bg: DESK.primarySoft, fg: DESK.primary }
	return { label: 'New', bg: DESK.warningSoft, fg: DESK.warning }
}

const about = (row: OfficerApplication) => {
	if (row.status === 'changes_requested') return `Asked for: ${row.asked_for.join(', ') || 'documents'}`
	if (row.reuploaded) {
		const [first, ...others] = row.reuploaded.documents
		const more = others.length ? ` and ${others.length} more` : ''
		return `Re-uploaded ${first}${more} · ${agoText(row.reuploaded.hours_ago).toLowerCase()}`
	}
	return [row.role, row.speciality, row.city].filter(Boolean).join(' · ')
}

export default function MyQueue({ ready, waiting }: { ready: OfficerApplication[]; waiting: OfficerApplication[] }) {
	const [tab, setTab] = useState<Tab>('ready')
	const rows = tab === 'ready' ? ready : waiting

	return (
		<Box component="section" sx={{ ...CARD, boxShadow: RAISED, overflow: 'hidden' }}>
			<Box
				sx={{
					display: 'flex',
					justifyContent: 'space-between',
					alignItems: 'center',
					gap: '12px',
					p: '14px 16px 6px',
				}}
			>
				<Box>
					<Box component="h2" sx={{ m: 0, fontSize: 16, fontWeight: 800 }}>
						My queue
					</Box>
					<Box sx={{ fontSize: 13, color: DESK.muted }}>Longest waiting first</Box>
				</Box>
				{ready[0] && (
					<Box
						component={Link}
						to={reviewPath(ready[0])}
						sx={{
							...BUTTON,
							height: 40,
							px: '16px',
							fontSize: 14,
							fontWeight: 800,
							border: 0,
							bgcolor: DESK.primary,
							color: DESK.raised,
						}}
					>
						Start next review
					</Box>
				)}
			</Box>
			<Box sx={{ px: '16px' }}>
				<UnderlineTabs
					accent
					showCounts
					ariaLabel="My applications"
					value={tab}
					onChange={setTab}
					options={[
						{ value: 'ready', label: 'Ready to review', count: ready.length },
						{ value: 'waiting', label: 'Waiting on applicant', count: waiting.length },
					]}
				/>
			</Box>

			{rows.length === 0 && (
				<Box sx={{ p: '20px 16px', fontSize: 14, color: DESK.muted }}>{WORDS[tab].empty}</Box>
			)}
			{rows.map((row) => (
				<Box
					key={`${row.type}-${row.id}`}
					component={Link}
					to={reviewPath(row)}
					aria-label={`Open ${row.name}`}
					sx={{
						display: 'grid',
						gridTemplateColumns: {
							xs: '32px minmax(0, 1fr) 18px',
							sm: '32px minmax(0, 1fr) 130px 100px 18px',
						},
						alignItems: 'center',
						gap: '12px',
						p: '10px 16px',
						borderBottom: `1px solid ${DESK.lineSoft}`,
						color: DESK.ink,
						textDecoration: 'none',
					}}
				>
					<AvatarTile initials={initialsOf(row.name)} size={32} radius="round" />
					<Box sx={{ minWidth: 0 }}>
						<Box sx={{ fontSize: 14, fontWeight: 800 }}>{row.name}</Box>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>{about(row)}</Box>
					</Box>
					<Box sx={{ display: { xs: 'none', sm: 'block' }, textAlign: 'right' }}>
						<Box
							sx={{
								fontSize: 13,
								fontWeight: 800,
								color: row.waiting_hours >= 24 ? DESK.danger : DESK.ink,
							}}
						>
							{waitingText(row.waiting_hours)} in queue
						</Box>
						<Box sx={{ fontSize: 12, color: DESK.muted }}>
							{row.documents_verified} / {row.documents_total} documents
						</Box>
					</Box>
					<Box sx={{ display: { xs: 'none', sm: 'flex' }, justifyContent: 'center' }}>
						<StatusPill size="md" {...chipOf(row)} />
					</Box>
					<DeskIcon d={DESK_ICONS.chevronRight} size={16} />
				</Box>
			))}
			<Box sx={{ p: '10px 16px', fontSize: 12, color: DESK.muted }}>{WORDS[tab].foot}</Box>
		</Box>
	)
}
