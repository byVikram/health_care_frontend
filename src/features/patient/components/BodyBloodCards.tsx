// src/features/patient/components/BodyBloodCards.tsx
//
// The cards of the Health details screen that live on the patient's personal record (the same ones the app shows there):
// "Body & blood" (blood group, height, weight) and, for the account holder, "Emergency contacts" (a list: name, relationship, phone,
// one of them the primary).
import { useState } from 'react'
import { Box } from '@mui/material'
import AppInput from '../../../components/common/Input/AppInput'
import AppSelect from '../../../components/common/Select/AppSelect'
import DeskButton from '../../../components/common/Button/DeskButton'
import { FormSection, FieldGrid, FieldCell, IconAction } from '../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../../../components/common/ProfileShell/profileIcons'
import StatusPill from '../../../components/common/StatusPill/StatusPill'
import { DESK } from '../../../styles/deskTokens'
import { isValidIndianMobile, MOBILE_ERROR } from '../../../utils/regex'
import { BLOOD_GROUP_OPTIONS, withCurrent } from '../familyMemberForm'
import type { EmergencyContact, PatientPersonal } from '../../../types/patient'

interface BodyBloodCardsProps {
	data: PatientPersonal
	onChange: (updated: Partial<PatientPersonal>) => void
}

/** Numbers only, as in the app (height and weight are digits and a point, up to 5 characters). */
const digitsOnly = (value: string) => value.replace(/[^\d.]/g, '').slice(0, 5)

export function BodyBloodCard({ data, onChange }: BodyBloodCardsProps) {
	return (
		<FormSection title="Body & blood">
			<FieldGrid>
				<FieldCell>
					<AppSelect
						label="Blood group"
						value={data.blood_group || ''}
						options={withCurrent(BLOOD_GROUP_OPTIONS, data.blood_group || '')}
						placeholder="Select blood group"
						onChange={(e) => onChange({ blood_group: e.target.value as string })}
					/>
				</FieldCell>
				<FieldCell>
					<AppInput
						label="Height (cm)"
						value={data.height}
						placeholder="e.g. 170"
						onChange={(e) => onChange({ height: digitsOnly(e.target.value) })}
					/>
				</FieldCell>
				<FieldCell>
					<AppInput
						label="Weight (kg)"
						value={data.weight}
						placeholder="e.g. 65"
						onChange={(e) => onChange({ weight: digitsOnly(e.target.value) })}
					/>
				</FieldCell>
			</FieldGrid>
		</FormSection>
	)
}

/** The saved contacts: the list, or the one contact an older record has in the two single fields. */
const contactsOf = (data: PatientPersonal): EmergencyContact[] => {
	if (data.emergency_contacts?.length) return data.emergency_contacts
	const old = data.emergency_contact
	return old?.name || old?.number ? [{ name: old.name, relation: '', phone: old.number, is_primary: true }] : []
}

interface ContactForm {
	/** The contact being edited; null = a new one. */
	index: number | null
	draft: EmergencyContact
	tried: boolean
}

export function EmergencyContactCard({ data, onChange }: BodyBloodCardsProps) {
	const contacts = contactsOf(data)
	const [form, setForm] = useState<ContactForm | null>(null)

	const start = (index: number | null) =>
		setForm({
			index,
			draft: index === null ? { name: '', relation: '', phone: '', is_primary: false } : contacts[index],
			tried: false,
		})

	const problems = (c: EmergencyContact) => ({
		name: c.name.trim() ? '' : 'Enter the contact name',
		phone: isValidIndianMobile(c.phone) ? '' : MOBILE_ERROR,
	})

	const submit = () => {
		if (!form) return
		const found = problems(form.draft)
		if (found.name || found.phone) {
			setForm({ ...form, tried: true })
			return
		}
		const item = {
			...form.draft,
			name: form.draft.name.trim(),
			relation: form.draft.relation.trim(),
			phone: form.draft.phone.trim(),
		}
		const list = [...contacts]
		if (form.index === null) list.push({ ...item, is_primary: list.length === 0 })
		else list[form.index] = item
		onChange({ emergency_contacts: list })
		setForm(null)
	}

	const remove = (index: number) => {
		const list = contacts.filter((_, i) => i !== index)
		// there is always a primary contact while there are contacts
		if (list.length && !list.some((c) => c.is_primary)) list[0] = { ...list[0], is_primary: true }
		onChange({ emergency_contacts: list })
		if (form?.index === index) setForm(null)
	}

	const found = form ? problems(form.draft) : { name: '', phone: '' }

	return (
		<FormSection
			title="Emergency contacts"
			action={
				<DeskButton
					label="Add"
					kind="secondary"
					size="md"
					icon={PROFILE_ICONS.plus}
					fullWidth={false}
					onClick={() => start(null)}
				/>
			}
		>
			{contacts.length === 0 && !form ? (
				<Box sx={{ fontSize: 13, color: DESK.muted }}>No contacts added yet.</Box>
			) : null}

			{contacts.map((c, i) => (
				<Box
					key={`${c.name}-${i}`}
					sx={{
						display: 'flex',
						alignItems: 'center',
						gap: '12px',
						p: '12px 14px',
						border: `1px solid ${DESK.line}`,
						borderRadius: '12px',
					}}
				>
					<Box sx={{ flexGrow: 1, minWidth: 0 }}>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
							<Box component="b" sx={{ fontSize: 14 }}>
								{c.name}
							</Box>
							{c.is_primary ? <StatusPill tone="ok" label="Primary" /> : null}
						</Box>
						<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
							{[c.relation, c.phone].filter(Boolean).join(' · ')}
						</Box>
					</Box>
					<IconAction icon={PROFILE_ICONS.edit} label={`Edit ${c.name}`} onClick={() => start(i)} />
					<IconAction
						icon={PROFILE_ICONS.trash}
						label={`Remove ${c.name}`}
						danger
						onClick={() => remove(i)}
					/>
				</Box>
			))}

			{form ? (
				<Box
					sx={{
						display: 'flex',
						flexDirection: 'column',
						gap: '14px',
						p: '14px',
						border: `1px dashed ${DESK.line}`,
						borderRadius: '12px',
					}}
				>
					<FieldGrid>
						<FieldCell>
							<AppInput
								label="Name *"
								value={form.draft.name}
								placeholder="Full name"
								error={form.tried && Boolean(found.name)}
								helperText={form.tried ? found.name : undefined}
								slotProps={{ htmlInput: { maxLength: 100 } }}
								onChange={(e) => setForm({ ...form, draft: { ...form.draft, name: e.target.value } })}
							/>
						</FieldCell>
						<FieldCell>
							<AppInput
								label="Relationship"
								value={form.draft.relation}
								placeholder="e.g. Brother"
								slotProps={{ htmlInput: { maxLength: 50 } }}
								onChange={(e) =>
									setForm({ ...form, draft: { ...form.draft, relation: e.target.value } })
								}
							/>
						</FieldCell>
						<FieldCell>
							<AppInput
								label="Phone number *"
								value={form.draft.phone}
								placeholder="+91"
								type="tel"
								error={form.tried && Boolean(found.phone)}
								helperText={form.tried ? found.phone : undefined}
								slotProps={{ htmlInput: { maxLength: 15 } }}
								onChange={(e) => setForm({ ...form, draft: { ...form.draft, phone: e.target.value } })}
							/>
						</FieldCell>
					</FieldGrid>
					<Box sx={{ display: 'flex', gap: '8px' }}>
						<DeskButton
							label={form.index === null ? 'Add' : 'Save'}
							kind="primary"
							size="md"
							fullWidth={false}
							onClick={submit}
						/>
						<DeskButton
							label="Cancel"
							kind="secondary"
							size="md"
							fullWidth={false}
							onClick={() => setForm(null)}
						/>
					</Box>
				</Box>
			) : null}
		</FormSection>
	)
}
