// src/features/admin/patients/components/PatientProfile.tsx
//
// Who the patient is, where they live and who else is on the account. No medical records: support cannot see them.
import { Box } from '@mui/material'
import AvatarTile from '../../../../components/common/Avatar/AvatarTile'
import { DESK } from '../../../../styles/deskTokens'
import AccountActions from '../../shared/people/AccountActions'
import { DetailsGrid, SectionCard } from '../../shared/people/RecordParts'
import { initialsOf } from '../../verification/verificationFormat'
import type { PatientRecord } from '../types'

const birthDate = (value: string | null, age: number | null) => {
	if (!value) return null
	const date = new Date(`${value.slice(0, 10)}T00:00:00`).toLocaleDateString('en-IN', {
		day: 'numeric',
		month: 'short',
		year: 'numeric',
	})
	return age === null ? date : `${date} · ${age} yrs`
}

const Empty = ({ text }: { text: string }) => <Box sx={{ fontSize: 14, color: DESK.muted }}>{text}</Box>

export default function PatientProfile({ record, onChanged }: { record: PatientRecord; onChanged: () => void }) {
	const { personal, addresses, family, account } = record

	return (
		<Box sx={{ display: 'grid', gap: '16px', gridTemplateColumns: { xs: '1fr', md: 'repeat(2, minmax(0, 1fr))' } }}>
			<SectionCard title="Personal" caps>
				<DetailsGrid
					columns={2}
					items={[
						{ label: 'Gender', value: personal.gender },
						{ label: 'Date of birth', value: birthDate(personal.date_of_birth, personal.age) },
						{ label: 'Blood group', value: personal.blood_group },
						{ label: '', value: null }, // phone and email share a row
						{ label: 'Phone', value: account.phone },
						{ label: 'Email', value: account.email },
					]}
				/>
			</SectionCard>
			<SectionCard title="Saved addresses" caps>
				{addresses.length === 0 ? (
					<Empty text="No saved address." />
				) : (
					<DetailsGrid
						columns={2}
						items={addresses.map((address) => ({
							label: address.label || 'Address',
							value: address.address,
						}))}
					/>
				)}
			</SectionCard>
			<SectionCard title="Family members" caps>
				{family.length === 0 ? (
					<Empty text="Nobody else on this account." />
				) : (
					<Box>
						{family.map((member) => (
							<Box key={member.id} sx={{ display: 'flex', alignItems: 'center', gap: '10px', py: '8px' }}>
								<AvatarTile
									initials={initialsOf(member.name)}
									size={34}
									radius="round"
									bg="#F0F3F3"
									ink={DESK.ink}
								/>
								<Box>
									<Box sx={{ fontSize: 14, fontWeight: 700 }}>{member.name}</Box>
									<Box sx={{ fontSize: 12, color: DESK.muted }}>
										{[member.relation, member.age === null ? null : `${member.age} yrs`]
											.filter(Boolean)
											.join(' · ')}
									</Box>
								</Box>
							</Box>
						))}
					</Box>
				)}
			</SectionCard>
			<AccountActions kind="patient" name={record.name} account={account} onChanged={onChanged} />
		</Box>
	)
}
