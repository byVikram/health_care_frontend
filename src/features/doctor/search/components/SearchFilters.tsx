// src/features/doctor/search/components/SearchFilters.tsx
//
// The filter card on the left of the doctor search: Consult type, Availability, Consultation fee, Experience and Gender. Every one of
// them is a filter the search endpoint takes (appointment_mode, available_today, fee_range, min_experience, gender), so the list
// the server returns is already filtered.
import TuneRoundedIcon from '@mui/icons-material/TuneRounded'
import { Box } from '@mui/material'
import type { ReactNode } from 'react'
import FilterSheet from '../../../../components/common/FilterSheet/FilterSheet'
import { customScrollbar } from '../../../../styles/commonStyles'
import { DESK } from '../../../../styles/deskTokens'
import type { FilterState } from '../doctorSearchFilters'

interface SearchFiltersProps {
	filters: FilterState
	onChange: (filters: FilterState) => void
	onClear: () => void
	hasFilters: boolean
	/** The sort control, shown beside the Filters button on phones and tablets. */
	mobileSort?: ReactNode
}

const CONSULT_TYPES: { id: FilterState['consultationType']; label: string }[] = [
	{ id: 'all', label: 'All' },
	{ id: 'clinic', label: 'Clinic' },
	{ id: 'video', label: 'Video' },
]

const AVAILABILITY: { id: FilterState['available']; label: string }[] = [
	{ id: 'today', label: 'Today' },
	{ id: 'tomorrow', label: 'Tomorrow' },
]

const FEE_BANDS = [
	{ id: '0-499', label: 'Under ₹500' },
	{ id: '500-800', label: '₹500 – ₹800' },
	{ id: '801-', label: 'Above ₹800' },
]

const EXPERIENCE = [
	{ id: 5, label: '5+ years' },
	{ id: 10, label: '10+ years' },
	{ id: 15, label: '15+ years' },
]

const GENDERS = [
	{ id: 'female', label: 'Female' },
	{ id: 'male', label: 'Male' },
] as const

const LANGUAGES = ['English', 'Hindi', 'Telugu', 'Tamil', 'Kannada', 'Malayalam', 'Marathi', 'Bengali', 'Gujarati']

const legendSx = { p: 0, mb: '12px', fontSize: 14, fontWeight: 800 } as const
const groupSx = { m: 0, p: '16px 0', border: 0, borderTop: `1px solid ${DESK.lineSoft}`, minWidth: 0 } as const

function Pill({ on, label, onClick }: { on: boolean; label: string; onClick: () => void }) {
	return (
		<Box
			component="button"
			type="button"
			aria-pressed={on}
			onClick={onClick}
			sx={{
				height: 38,
				px: '18px',
				borderRadius: '9999px',
				border: `1.5px solid ${on ? DESK.primary : DESK.lineStrong}`,
				bgcolor: on ? DESK.primarySoft : DESK.raised,
				color: on ? DESK.primary : DESK.ink,
				fontFamily: 'inherit',
				fontSize: 14,
				fontWeight: 800,
				cursor: 'pointer',
			}}
		>
			{label}
		</Box>
	)
}

function Check({ on, label, onChange }: { on: boolean; label: string; onChange: () => void }) {
	return (
		<Box
			component="label"
			sx={{ height: 34, display: 'flex', alignItems: 'center', gap: '10px', fontSize: 14, cursor: 'pointer' }}
		>
			<Box
				component="input"
				type="checkbox"
				checked={on}
				onChange={onChange}
				sx={{ width: 18, height: 18, m: 0, accentColor: DESK.primary }}
			/>
			{label}
		</Box>
	)
}

export default function SearchFilters({ filters, onChange, onClear, hasFilters, mobileSort }: SearchFiltersProps) {
	const toggleFee = (id: string) =>
		onChange({
			...filters,
			feeBands: filters.feeBands.includes(id)
				? filters.feeBands.filter((b) => b !== id)
				: [...filters.feeBands, id],
		})

	const activeCount =
		(filters.consultationType !== 'all' ? 1 : 0) +
		(filters.available ? 1 : 0) +
		filters.feeBands.length +
		(filters.minExperience > 0 ? 1 : 0) +
		(filters.gender ? 1 : 0) +
		filters.languages.length

	const toggleLanguage = (language: string) =>
		onChange({
			...filters,
			languages: filters.languages.some((l) => l.toLowerCase() === language.toLowerCase())
				? filters.languages.filter((l) => l.toLowerCase() !== language.toLowerCase())
				: [...filters.languages, language],
		})

	return (
		<FilterSheet
			activeCount={activeCount}
			sort={mobileSort}
			desktopSx={{
				width: 306,
				p: '8px 22px 12px',
				// Sticky on desktop: the card is capped to the space under the navbar and scrolls inside itself.
				maxHeight: 'calc(100vh - 104px)',
				overflowY: 'auto',
				overscrollBehavior: 'contain',
				...customScrollbar,
			}}
		>
			<Box sx={{ display: 'flex', alignItems: 'center', py: '14px' }}>
				<Box component="b" sx={{ flexGrow: 1, fontSize: 18, display: 'flex', alignItems: 'center', gap: '8px' }}>
					<TuneRoundedIcon sx={{ fontSize: 22 }} />
					Filters
				</Box>
				{hasFilters ? (
					<Box
						component="button"
						type="button"
						onClick={onClear}
						sx={{
							border: 0,
							p: 0,
							bgcolor: 'transparent',
							color: DESK.primary,
							fontFamily: 'inherit',
							fontSize: 14,
							fontWeight: 800,
							cursor: 'pointer',
						}}
					>
						Clear all
					</Box>
				) : null}
			</Box>

			<Box component="fieldset" sx={groupSx}>
				<Box component="legend" sx={legendSx}>
					Consult type
				</Box>
				<Box
					role="radiogroup"
					aria-label="Consult type"
					sx={{ display: 'flex', gap: '8px', '& > button': { flex: 1, px: 0 } }}
				>
					{CONSULT_TYPES.map((type) => (
						<Pill
							key={type.id}
							on={filters.consultationType === type.id}
							label={type.label}
							onClick={() => onChange({ ...filters, consultationType: type.id })}
						/>
					))}
				</Box>
			</Box>

			<Box component="fieldset" sx={groupSx}>
				<Box component="legend" sx={legendSx}>
					Availability
				</Box>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
					{AVAILABILITY.map((option) => (
						<Pill
							key={option.id}
							on={filters.available === option.id}
							label={option.label}
							onClick={() =>
								onChange({ ...filters, available: filters.available === option.id ? '' : option.id })
							}
						/>
					))}
				</Box>
			</Box>

			<Box component="fieldset" sx={groupSx}>
				<Box component="legend" sx={legendSx}>
					Consultation fee
				</Box>
				{FEE_BANDS.map((band) => (
					<Check
						key={band.id}
						on={filters.feeBands.includes(band.id)}
						label={band.label}
						onChange={() => toggleFee(band.id)}
					/>
				))}
			</Box>

			<Box component="fieldset" sx={groupSx}>
				<Box component="legend" sx={legendSx}>
					Experience
				</Box>
				{EXPERIENCE.map((e) => (
					<Check
						key={e.id}
						on={filters.minExperience === e.id}
						label={e.label}
						onChange={() =>
							onChange({ ...filters, minExperience: filters.minExperience === e.id ? 0 : e.id })
						}
					/>
				))}
			</Box>

			<Box component="fieldset" sx={groupSx}>
				<Box component="legend" sx={legendSx}>
					Gender
				</Box>
				{GENDERS.map((g) => (
					<Check
						key={g.id}
						on={filters.gender === g.id}
						label={g.label}
						onChange={() => onChange({ ...filters, gender: filters.gender === g.id ? '' : g.id })}
					/>
				))}
			</Box>

			<Box component="fieldset" sx={{ ...groupSx, pb: '8px' }}>
				<Box component="legend" sx={legendSx}>
					Language
				</Box>
				{LANGUAGES.map((language) => (
					<Check
						key={language}
						on={filters.languages.some((l) => l.toLowerCase() === language.toLowerCase())}
						label={language}
						onChange={() => toggleLanguage(language)}
					/>
				))}
			</Box>
		</FilterSheet>
	)
}
