// src/features/patient/components/PatientFamilySection.tsx
//
// The "Family members" screen of the profile: one card per family member (from useFamilyMembers), a notice when someone's details are
// missing and the "Add family member" tile. "View & edit" opens that person's own screen (the profile page's member mode); adding
// uses the same FamilyMemberModal as the rest of the app.
import { Box } from '@mui/material'
import { useState } from 'react'
import DeskButton from '../../../components/common/Button/DeskButton'
import ProfileCard, { AddTile, InfoLine, Notice, ProfileGrid } from '../../../components/common/ProfileShell/ProfileCard'
import AvatarTile from '../../../components/common/Avatar/AvatarTile'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import { initialOf } from '../../../components/common/ProfileShell/ProfileShell'
import type { FamilyMemberOption } from '../../../hooks/useFamilyMembers'
import { DESK } from '../../../styles/deskTokens'
import FamilyMemberModal from './FamilyMemberModal'

interface PatientFamilySectionProps {
	/** The family without the account holder. */
	members: FamilyMemberOption[]
	onOpenMember: (id: string) => void
}

const ageText = (m: FamilyMemberOption) => (m.age !== '' && m.age !== undefined ? `${m.age} yrs` : '')

export default function PatientFamilySection({ members, onOpenMember }: PatientFamilySectionProps) {
	const [adding, setAdding] = useState(false)
	const incomplete = members.filter((m) => !m.isComplete)
	const first = incomplete[0]

	return (
		<>
			<ProfileGrid>
				{first ? (
					<Box sx={{ gridColumn: 'span 2' }}>
						<Notice
							tone="wait"
							action={<DeskButton label="Add details" kind="primary" onClick={() => onOpenMember(first.id)} />}
						>
							<b>Complete {incomplete.length === 1 ? `${first.name}'s` : 'your family members\''} details.</b> Added while
							booking · date of birth and health info missing.
						</Notice>
					</Box>
				) : null}

				{members.map((m) => (
					<ProfileCard key={m.id} span={1}>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
							<AvatarTile src={m.avatar} initials={initialOf(m.name)} size={44} radius="round" />
							<Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
								<Box component="b" sx={{ fontSize: 16 }}>
									{m.name}
								</Box>
								<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
									{[m.relationship, ageText(m)].filter(Boolean).join(' · ')}
								</Box>
								<Box>{m.isComplete ? <StatusPill tone="ok" label="Complete" /> : <StatusPill tone="wait" label="Add details" />}</Box>
							</Box>
						</Box>
						<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
							<InfoLine label="Blood group" value={m.bloodGroup || 'Don’t know'} />
							{!m.isComplete ? <InfoLine label="Date of birth" value="Missing" danger={m.age === ''} /> : null}
						</Box>
						<Box>
							<DeskButton
								label={m.isComplete ? 'View & edit' : 'Complete details'}
								kind="primary"
								onClick={() => onOpenMember(m.id)}
							/>
						</Box>
					</ProfileCard>
				))}

				<AddTile label="Add family member" sub="Parents, spouse, children or anyone you care for" minHeight={200} onClick={() => setAdding(true)} />

				<Box sx={{ gridColumn: 'span 2' }}>
					<Notice>Each member gets their own Karola ID and QR. Their reports and prescriptions are kept separately from yours.</Notice>
				</Box>
			</ProfileGrid>
			{adding ? <FamilyMemberModal key="new" open onClose={() => setAdding(false)} /> : null}
		</>
	)
}
