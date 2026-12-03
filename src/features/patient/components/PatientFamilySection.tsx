// src/features/patient/components/PatientFamilySection.tsx
//
// The "Family members" screen of the profile: one card per family member (from useFamilyMembers), a notice when someone's details are
// missing and the "Add family member" tile. "View & edit" opens that person's own screen (the profile page's member mode); adding
// opens the same screen, empty (the profile page's "new member" mode).
import { Box } from '@mui/material'
import DeskButton from '../../../components/common/Button/DeskButton'
import ProfileCard, {
	AddTile,
	IconAction,
	InfoLine,
	Notice,
	ProfileGrid,
} from '../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../../../components/common/ProfileShell/profileIcons'
import { ProfileCardsSkeleton } from '../../../components/common/ProfileShell/ProfileSkeleton'
import AvatarTile from '../../../components/common/Avatar/AvatarTile'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import { initialOf } from '../../../components/common/ProfileShell/ProfileShell'
import type { FamilyMemberOption } from '../../../hooks/useFamilyMembers'
import { DESK } from '../../../styles/deskTokens'

interface PatientFamilySectionProps {
	/** The family without the account holder. */
	members: FamilyMemberOption[]
	onOpenMember: (id: string) => void
	/** Opens the screen for a new member. */
	onAdd: () => void
	/** The bin on a card (the screen asks to confirm). */
	onDelete: (id: string) => void
	/** The list is still loading. */
	loading?: boolean
}

const ageText = (m: FamilyMemberOption) => (m.age !== '' && m.age !== undefined ? `${m.age} yrs` : '')

export default function PatientFamilySection({
	members,
	onOpenMember,
	onAdd,
	onDelete,
	loading = false,
}: PatientFamilySectionProps) {
	const incomplete = members.filter((m) => !m.isComplete)
	if (loading && members.length === 0) return <ProfileCardsSkeleton cards={2} columns={2} rows={2} />
	const first = incomplete[0]

	return (
		<>
			<ProfileGrid>
				{first ? (
					<Box sx={{ gridColumn: 'span 2' }}>
						<Notice
							tone="wait"
							action={
								<DeskButton label="Add details" kind="primary" onClick={() => onOpenMember(first.id)} />
							}
						>
							<b>
								Complete {incomplete.length === 1 ? `${first.name}'s` : "your family members'"} details.
							</b>{' '}
							Added while booking · date of birth and health info missing.
						</Notice>
					</Box>
				) : null}

				{members.map((m) => (
					<ProfileCard key={m.id} span={1}>
						<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '12px' }}>
							<AvatarTile src={m.avatar} initials={initialOf(m.name)} size={44} radius="round" />
							<Box
								sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}
							>
								<Box component="b" sx={{ fontSize: 16 }}>
									{m.name}
								</Box>
								<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
									{[m.relationship, ageText(m)].filter(Boolean).join(' · ')}
								</Box>
								<Box>
									{m.isComplete ? (
										<StatusPill tone="ok" label="Complete" />
									) : (
										<StatusPill tone="wait" label="Add details" />
									)}
								</Box>
							</Box>
							<Box sx={{ display: 'flex', gap: '8px' }}>
								<IconAction
									icon={PROFILE_ICONS.edit}
									label={m.isComplete ? `Edit ${m.name}` : `Complete ${m.name}'s details`}
									onClick={() => onOpenMember(m.id)}
								/>
								<IconAction
									icon={PROFILE_ICONS.trash}
									label={`Remove ${m.name}`}
									danger
									onClick={() => onDelete(m.id)}
								/>
							</Box>
						</Box>
						<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
							<InfoLine label="Blood group" value={m.bloodGroup || 'Don’t know'} />
							{!m.isComplete ? (
								<InfoLine label="Date of birth" value="Missing" danger={m.age === ''} />
							) : null}
						</Box>
					</ProfileCard>
				))}

				<AddTile
					label="Add family member"
					sub="Parents, spouse, children or anyone you care for"
					onClick={onAdd}
				/>

				<Box sx={{ gridColumn: 'span 2' }}>
					<Notice>Their reports and prescriptions are kept separately from yours.</Notice>
				</Box>
			</ProfileGrid>
		</>
	)
}
