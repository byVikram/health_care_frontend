// src/features/patient/components/MedicalTab.tsx
import { useState } from 'react'
import type { ReactNode } from 'react'
import { Box } from '@mui/material'
import AppInput from '../../../components/common/Input/AppInput'
import DeskButton from '../../../components/common/Button/DeskButton'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { FormSection, SaveFooter, IconAction, Notice } from '../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../../../components/common/ProfileShell/profileIcons'
import { DESK } from '../../../styles/deskTokens'
import type { PatientMedical } from '../../../types/patient'

interface MedicalTabProps {
	data: PatientMedical
	onChange: (updated: Partial<PatientMedical>) => void
	handleSave: () => void | Promise<void>
	/** The screen draws one save for the whole page (Health also holds the lifestyle card). */
	hideSaveBar?: boolean
	/** Cards drawn before the allergies card / after the family history card (the body and emergency cards of Health). */
	before?: ReactNode
	after?: ReactNode
}

type SectionKey = keyof PatientMedical

interface Section {
	key: SectionKey
	label: string
	dialogLabel: string
}

const ALLERGIES: Section = { key: 'allergies', label: 'Allergies', dialogLabel: 'Allergy' }
const CONDITIONS: Section = { key: 'chronic_conditions', label: 'Chronic conditions', dialogLabel: 'Chronic disease' }
const MEDICINES: Section = { key: 'current_medications', label: 'Current medicines', dialogLabel: 'Medication' }
const FAMILY: Section = { key: 'family_history', label: 'Family medical history', dialogLabel: 'Family history entry' }

export default function MedicalTab({ data, onChange, handleSave, hideSaveBar = false, before, after }: MedicalTabProps) {
	const [isDirty, setIsDirty] = useState(false)
	const [saving, setSaving] = useState(false)

	// Inline adding state
	const [activeInputSection, setActiveInputSection] = useState<SectionKey | null>(null)
	const [inputValue, setInputValue] = useState('')

	const getItems = (key: SectionKey): string[] => {
		const val = data[key]
		return Array.isArray(val) ? val : []
	}

	const startAdding = (section: Section) => {
		setActiveInputSection(section.key)
		setInputValue('')
	}

	const cancelAdding = () => {
		setActiveInputSection(null)
		setInputValue('')
	}

	const handleInlineAdd = () => {
		if (!activeInputSection || !inputValue.trim()) return
		const current = getItems(activeInputSection)
		const patch: Partial<PatientMedical> = {}
		patch[activeInputSection] = [...current, inputValue.trim()]
		onChange(patch)
		setInputValue('')
		setActiveInputSection(null)
		setIsDirty(true)
	}

	const handleDelete = (key: SectionKey, index: number) => {
		const current = getItems(key)
		const patch: Partial<PatientMedical> = {}
		patch[key] = current.filter((_, i) => i !== index)
		onChange(patch)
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

	const addButton = (section: Section, label: string) => (
		<DeskButton
			label={label}
			kind="secondary"
			size="md"
			icon={PROFILE_ICONS.plus}
			fullWidth={false}
			onClick={() => startAdding(section)}
		/>
	)

	const addRow = (section: Section) =>
		activeInputSection === section.key ? (
			<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
				<Box sx={{ flexGrow: 1, minWidth: 220 }}>
					<AppInput
						value={inputValue}
						onChange={(e) => setInputValue(e.target.value)}
						onKeyDown={(e) => {
							if (e.key === 'Enter') handleInlineAdd()
							if (e.key === 'Escape') cancelAdding()
						}}
						placeholder={`Add ${section.dialogLabel}`}
						autoFocus
					/>
				</Box>
				<DeskButton
					label="Add"
					kind="primary"
					size="md"
					fullWidth={false}
					disabled={!inputValue.trim()}
					onClick={handleInlineAdd}
				/>
				<DeskButton label="Cancel" kind="secondary" size="md" fullWidth={false} onClick={cancelAdding} />
			</Box>
		) : null

	// Tag-style list (allergies, conditions, surgeries, family history).
	const renderTags = (section: Section) => {
		const items = getItems(section.key)
		return (
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
					<Box sx={{ flexGrow: 1, fontSize: 14, fontWeight: 800 }}>{section.label}</Box>
					{addButton(section, 'Add')}
				</Box>
				{addRow(section)}
				{items.length > 0 ? (
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
						{items.map((item, idx) => (
							<Box
								key={`${item}-${idx}`}
								sx={{
									display: 'inline-flex',
									alignItems: 'center',
									gap: '6px',
									height: 32,
									pl: '12px',
									pr: '8px',
									borderRadius: '8px',
									bgcolor: DESK.chip,
									fontSize: 13,
									fontWeight: 700,
								}}
							>
								{item}
								<Box
									component="button"
									type="button"
									aria-label={`Remove ${item}`}
									onClick={() => handleDelete(section.key, idx)}
									sx={{
										border: 0,
										bgcolor: 'transparent',
										color: DESK.muted,
										p: 0,
										display: 'inline-flex',
										cursor: 'pointer',
									}}
								>
									<DeskIcon d="M6 6l12 12M18 6L6 18" size={13} strokeWidth={2.6} />
								</Box>
							</Box>
						))}
					</Box>
				) : activeInputSection !== section.key ? (
					<Box sx={{ fontSize: 13, color: DESK.muted }}>No items added yet.</Box>
				) : null}
			</Box>
		)
	}

	const saveBar = hideSaveBar ? null : <SaveFooter dirty={isDirty} saving={saving} onSave={onSave} />
	const medicines = getItems(MEDICINES.key)

	return (
		<>
			<Box>
				<Notice>Shared with your care team only. Your doctors see this before each visit.</Notice>
			</Box>

			{before}

			<FormSection title="Allergies & conditions" sub="Add anything your doctors should know about.">
				{renderTags(ALLERGIES)}
				{renderTags(CONDITIONS)}
			</FormSection>

			<FormSection
				title="Current medicines"
				sub="Medicines you take regularly."
				action={addButton(MEDICINES, 'Add medicine')}
			>
				{addRow(MEDICINES)}
				{medicines.length > 0 ? (
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
						{medicines.map((item, idx) => (
							<Box
								key={`${item}-${idx}`}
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
								<Box sx={{ flexGrow: 1, minWidth: 0, fontSize: 14, fontWeight: 700, overflowWrap: 'anywhere' }}>
									{item}
								</Box>
								<IconAction
									icon={PROFILE_ICONS.trash}
									label={`Remove ${item}`}
									danger
									onClick={() => handleDelete(MEDICINES.key, idx)}
								/>
							</Box>
						))}
					</Box>
				) : activeInputSection !== MEDICINES.key ? (
					<Box sx={{ fontSize: 13, color: DESK.muted }}>No items added yet.</Box>
				) : null}
			</FormSection>

			<FormSection title="Family medical history">
				{renderTags({ ...FAMILY, label: 'Conditions in your family' })}
			</FormSection>
			{after}
			{saveBar}
		</>
	)
}
