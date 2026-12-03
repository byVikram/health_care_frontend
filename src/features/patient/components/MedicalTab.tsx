// src/features/patient/components/MedicalTab.tsx
//
// The health cards of the patient's screen (the same as the app's): the notice, then (from the page) Body & blood, then Allergies &
// conditions (pick from the list or type your own), Current medicines (name, dosage and when) and, for the account holder, Family
// history (the conditions picked in the list and a note), then (from the page) the emergency contacts.
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Autocomplete, Box, TextField } from '@mui/material'
import AppInput from '../../../components/common/Input/AppInput'
import DeskButton from '../../../components/common/Button/DeskButton'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import {
	FormSection,
	FieldGrid,
	FieldCell,
	SaveFooter,
	IconAction,
	Notice,
} from '../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../../../components/common/ProfileShell/profileIcons'
import { DESK } from '../../../styles/deskTokens'
import { ALLERGY_OPTIONS, CONDITION_OPTIONS } from '../familyMemberForm'
import { medicineNameError } from '../../../utils/regex'
import type { Medication, PatientMedical } from '../../../types/patient'

interface MedicalTabProps {
	data: PatientMedical
	onChange: (updated: Partial<PatientMedical>) => void
	handleSave: () => void | Promise<void>
	/** The screen draws one save for the whole page (Health also holds the personal record's cards). */
	hideSaveBar?: boolean
	/** Cards drawn before the allergies card / after the family history card (the body and emergency cards of Health). */
	before?: ReactNode
	after?: ReactNode
	/** A family member: no family history (the app shows it for the account holder only). */
	member?: boolean
}

/** The conditions of the app's family history list. */
const FAMILY_HISTORY_OPTIONS = ['Diabetes', 'High BP', 'Heart disease', 'Cancer', 'Stroke', 'Asthma', 'Thyroid']

/** Splits the saved text into the picked conditions and the free note (the app stores them joined with ", "). */
const splitFamilyHistory = (value: string) => {
	const parts = (value || '').split(', ').filter((p) => p.trim())
	return {
		chips: parts.filter((p) => FAMILY_HISTORY_OPTIONS.includes(p)),
		note: parts.filter((p) => !FAMILY_HISTORY_OPTIONS.includes(p)).join(', '),
	}
}
const joinFamilyHistory = (chips: string[], note: string) => [...chips, note].filter((p) => p.trim()).join(', ')

const ALLERGY_LIST = ALLERGY_OPTIONS.map((o) => o.value)
const CONDITION_LIST = CONDITION_OPTIONS.map((o) => o.value)

/** The picked chips of a list (the same look as the other pick-lists of the profile). */
const chipSlot = {
	chip: {
		size: 'small' as const,
		sx: { bgcolor: DESK.primarySoft, color: DESK.primary, fontWeight: 700, borderRadius: '8px' },
	},
}

interface MedicineForm {
	/** The medicine being edited; null = a new one. */
	index: number | null
	draft: Medication
	tried: boolean
}

export default function MedicalTab({
	data,
	onChange,
	handleSave,
	hideSaveBar = false,
	before,
	after,
	member = false,
}: MedicalTabProps) {
	const [isDirty, setIsDirty] = useState(false)
	const [saving, setSaving] = useState(false)
	const [medicine, setMedicine] = useState<MedicineForm | null>(null)

	const change = (updated: Partial<PatientMedical>) => {
		onChange(updated)
		setIsDirty(true)
	}

	const onSave = async () => {
		setSaving(true)
		try {
			await handleSave()
			setIsDirty(false)
		} finally {
			setSaving(false)
		}
	}

	const medications = data.medications ?? []
	const family = splitFamilyHistory(data.family_history)

	const startMedicine = (index: number | null) =>
		setMedicine({
			index,
			draft: index === null ? { name: '', dose: '', frequency: '' } : medications[index],
			tried: false,
		})

	const submitMedicine = () => {
		if (!medicine) return
		if (medicineNameError(medicine.draft.name)) {
			setMedicine({ ...medicine, tried: true })
			return
		}
		const item = {
			name: medicine.draft.name.trim(),
			dose: medicine.draft.dose.trim(),
			frequency: medicine.draft.frequency.trim(),
		}
		const list = [...medications]
		if (medicine.index === null) list.push(item)
		else list[medicine.index] = item
		change({ medications: list })
		setMedicine(null)
	}

	const removeMedicine = (index: number) => {
		change({ medications: medications.filter((_, i) => i !== index) })
		if (medicine?.index === index) setMedicine(null)
	}

	/** A pick-list that also takes what you type (Enter). */
	const pickList = (
		label: string,
		options: string[],
		value: string[],
		set: (next: string[]) => void,
		placeholder: string
	) => (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
			<Box component="span" sx={{ fontSize: 13, fontWeight: 700, color: DESK.ink }}>
				{label}
			</Box>
			<Autocomplete
				multiple
				freeSolo
				options={options}
				value={value}
				onChange={(_, next) => set(next.map((v) => String(v).trim()).filter(Boolean))}
				renderInput={(params) => <TextField {...params} placeholder={value.length ? '' : placeholder} />}
				slotProps={chipSlot}
			/>
		</Box>
	)

	const saveBar = hideSaveBar ? null : <SaveFooter dirty={isDirty} saving={saving} onSave={onSave} />

	return (
		<>
			<Box>
				<Notice>
					<Box component="b" sx={{ display: 'block', fontSize: 14 }}>
						Doctors and nurses see this only for your bookings
					</Box>
					You can change it any time.
				</Notice>
			</Box>

			{before}

			<FormSection title="Allergies & conditions">
				{pickList(
					'Allergies',
					ALLERGY_LIST,
					data.allergies ?? [],
					(next) => change({ allergies: next }),
					'Select or type an allergy'
				)}
				{pickList(
					'Long-term conditions',
					CONDITION_LIST,
					data.chronic_conditions ?? [],
					(next) => change({ chronic_conditions: next }),
					'Select or type a condition'
				)}
			</FormSection>

			<FormSection
				title="Current medicines"
				action={
					<DeskButton
						label="Add"
						kind="secondary"
						size="md"
						icon={PROFILE_ICONS.plus}
						fullWidth={false}
						onClick={() => startMedicine(null)}
					/>
				}
			>
				{medications.length === 0 && !medicine ? (
					<Box sx={{ fontSize: 13, color: DESK.muted }}>No medicines added.</Box>
				) : null}

				{medications.map((m, idx) => (
					<Box
						key={`${m.name}-${idx}`}
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: '12px',
							p: '12px 14px',
							border: `1px solid ${DESK.line}`,
							borderRadius: '12px',
						}}
					>
						<Box
							sx={{
								width: 36,
								height: 36,
								borderRadius: '10px',
								bgcolor: DESK.primaryTint,
								color: DESK.primary,
								display: 'inline-flex',
								alignItems: 'center',
								justifyContent: 'center',
								flexShrink: 0,
							}}
						>
							<DeskIcon d={PROFILE_ICONS.pill} size={18} />
						</Box>
						<Box sx={{ flexGrow: 1, minWidth: 0 }}>
							<Box component="b" sx={{ display: 'block', fontSize: 14, overflowWrap: 'anywhere' }}>
								{m.name}
							</Box>
							<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
								{[m.dose, m.frequency].filter(Boolean).join(' · ')}
							</Box>
						</Box>
						<IconAction
							icon={PROFILE_ICONS.edit}
							label={`Edit ${m.name}`}
							onClick={() => startMedicine(idx)}
						/>
						<IconAction
							icon={PROFILE_ICONS.trash}
							label={`Remove ${m.name}`}
							danger
							onClick={() => removeMedicine(idx)}
						/>
					</Box>
				))}

				{medicine ? (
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
							<FieldCell full>
								<AppInput
									label="Medicine name *"
									value={medicine.draft.name}
									placeholder="e.g. Metformin 500 mg"
									error={medicine.tried && Boolean(medicineNameError(medicine.draft.name))}
									helperText={
										medicine.tried
											? (medicineNameError(medicine.draft.name) ?? undefined)
											: undefined
									}
									slotProps={{ htmlInput: { maxLength: 200 } }}
									onChange={(e) =>
										setMedicine({ ...medicine, draft: { ...medicine.draft, name: e.target.value } })
									}
								/>
							</FieldCell>
							<FieldCell>
								<AppInput
									label="Dosage"
									value={medicine.draft.dose}
									placeholder="e.g. 1 tablet"
									slotProps={{ htmlInput: { maxLength: 100 } }}
									onChange={(e) =>
										setMedicine({ ...medicine, draft: { ...medicine.draft, dose: e.target.value } })
									}
								/>
							</FieldCell>
							<FieldCell>
								<AppInput
									label="When"
									value={medicine.draft.frequency}
									placeholder="e.g. Morning, after food"
									slotProps={{ htmlInput: { maxLength: 100 } }}
									onChange={(e) =>
										setMedicine({
											...medicine,
											draft: { ...medicine.draft, frequency: e.target.value },
										})
									}
								/>
							</FieldCell>
						</FieldGrid>
						<Box sx={{ display: 'flex', gap: '8px' }}>
							<DeskButton
								label={medicine.index === null ? 'Add' : 'Save'}
								kind="primary"
								size="md"
								fullWidth={false}
								onClick={submitMedicine}
							/>
							<DeskButton
								label="Cancel"
								kind="secondary"
								size="md"
								fullWidth={false}
								onClick={() => setMedicine(null)}
							/>
						</Box>
					</Box>
				) : null}
			</FormSection>

			{!member && (
				<FormSection
					title="Family history"
					sub="Conditions that run in your family help doctors assess your risk."
				>
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
						<Box component="span" sx={{ fontSize: 13, fontWeight: 700, color: DESK.ink }}>
							Conditions in your family
						</Box>
						<Autocomplete
							multiple
							options={FAMILY_HISTORY_OPTIONS}
							value={family.chips}
							onChange={(_, next) => change({ family_history: joinFamilyHistory(next, family.note) })}
							renderInput={(params) => (
								<TextField {...params} placeholder={family.chips.length ? '' : 'Select conditions'} />
							)}
							slotProps={chipSlot}
						/>
					</Box>
					<AppInput
						label="Anything else (optional)"
						value={family.note}
						placeholder="e.g. Father had a heart attack at 55"
						slotProps={{ htmlInput: { maxLength: 300 } }}
						onChange={(e) => change({ family_history: joinFamilyHistory(family.chips, e.target.value) })}
					/>
				</FormSection>
			)}
			{after}
			{saveBar}
		</>
	)
}
