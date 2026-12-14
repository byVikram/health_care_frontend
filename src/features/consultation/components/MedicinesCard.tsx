// src/features/consultation/components/MedicinesCard.tsx
//
// "Medicines" of Today's consultation (the same card as the mobile app's): a search of LabStack's medicines (one row per product, each
// strength its own row) and one block per medicine on the prescription (how much in the morning / afternoon / night, in halves; before /
// after food; for how long). The list is held by the page and goes out as data (see consultationRx.ts).
import { useState } from 'react'
import {
	Box,
	IconButton,
	InputAdornment,
	MenuItem,
	TextField,
	ToggleButton,
	ToggleButtonGroup,
	Typography,
} from '@mui/material'
import AddIcon from '@mui/icons-material/Add'
import CloseIcon from '@mui/icons-material/Close'
import RemoveIcon from '@mui/icons-material/Remove'
import SearchIcon from '@mui/icons-material/Search'
import { customCardStyle } from '../../../styles/commonStyles'
import { DESK } from '../../../styles/deskTokens'
import {
	CUSTOM_DURATION,
	DOSE_MAX,
	DURATION_UNITS,
	MAX_PRESCRIPTION_LINES,
	RX_DURATIONS,
	RX_FOODS,
	RX_TIMES,
	dosePattern,
	doseText,
	formatDuration,
	newMedicine,
	stepDose,
	type DurationUnit,
	type RxFood,
	type RxMedicine,
} from '../consultationRx'
import { MIN_DRUG_QUERY, searchDrugs, useCatalogueSearch } from '../consultationCatalogue'
import { searchHint } from './cardStyles'

interface Props {
	meds: RxMedicine[]
	onChange: (meds: RxMedicine[]) => void
}

export default function MedicinesCard({ meds, onChange }: Props) {
	const [query, setQuery] = useState('')
	// The medicines whose custom duration is being typed (by id): each keeps its own number and unit.
	const [customs, setCustoms] = useState<Record<string, { count: string; unit: DurationUnit }>>({})

	const search = useCatalogueSearch(query, MIN_DRUG_QUERY, searchDrugs)
	// A product already on the prescription is not offered again.
	const suggestions = search.results.filter((s) => !meds.some((m) => m.drugId === s.drugId))
	const typed = query.trim()
	const noHit = typed.length > 1 && !search.loading && suggestions.length === 0
	const full = meds.length >= MAX_PRESCRIPTION_LINES

	const add = (name: string, drugId: string | null = null) => {
		const clean = name.trim()
		if (!clean || full) return
		onChange([...meds, newMedicine(clean, drugId)])
		setQuery('')
	}
	const patch = (id: string, change: Partial<RxMedicine>) =>
		onChange(meds.map((m) => (m.id === id ? { ...m, ...change } : m)))

	const pickDuration = (m: RxMedicine, value: string) => {
		if (value === CUSTOM_DURATION) {
			setCustoms((prev) => ({ ...prev, [m.id]: { count: '2', unit: 'weeks' } }))
			patch(m.id, { duration: formatDuration('2', 'weeks') })
			return
		}
		setCustoms((prev) => {
			const next = { ...prev }
			delete next[m.id]
			return next
		})
		patch(m.id, { duration: value })
	}
	const applyCustom = (id: string, count: string, unit: DurationUnit) => {
		setCustoms((prev) => ({ ...prev, [id]: { count, unit } }))
		patch(id, { duration: formatDuration(count || '1', unit) })
	}

	return (
		<Box sx={{ ...customCardStyle, mb: 2 }} aria-label="Medicines">
			<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', mb: 1.5 }}>
				<Typography variant="h6" sx={{ fontWeight: 600, color: 'primary.main' }}>
					Medicines
				</Typography>
				<Typography sx={{ fontSize: '12px', color: DESK.muted }}>
					{meds.length ? `${meds.length} added` : 'None yet'}
				</Typography>
			</Box>

			<TextField
				fullWidth
				size="small"
				value={query}
				onChange={(e) => setQuery(e.target.value)}
				placeholder="Search medicine to prescribe"
				disabled={full}
				slotProps={{
					input: {
						startAdornment: (
							<InputAdornment position="start">
								<SearchIcon sx={{ fontSize: 18, color: DESK.muted }} />
							</InputAdornment>
						),
					},
				}}
			/>
			{full && (
				<Typography sx={searchHint}>A prescription holds up to {MAX_PRESCRIPTION_LINES} medicines.</Typography>
			)}
			{typed.length > 0 && typed.length < MIN_DRUG_QUERY && (
				<Typography sx={searchHint}>Type at least {MIN_DRUG_QUERY} letters to search</Typography>
			)}
			{search.loading && <Typography sx={searchHint}>Searching…</Typography>}
			{search.failed && (
				<Typography sx={searchHint}>
					Could not load medicines ({search.reason}). You can add what you typed.
				</Typography>
			)}
			{suggestions.length > 0 && (
				<Box
					sx={{ mt: 1, border: '1px solid', borderColor: DESK.line, borderRadius: '8px', overflow: 'hidden' }}
				>
					{suggestions.map((s, i) => (
						<Box
							key={s.drugId}
							component="button"
							type="button"
							onClick={() => add(s.name, s.drugId)}
							aria-label={`Add ${s.name}`}
							sx={{
								display: 'block',
								width: '100%',
								textAlign: 'left',
								px: 1.5,
								py: 1,
								bgcolor: DESK.raised,
								border: 0,
								borderTop: i > 0 ? `1px solid ${DESK.lineSoft}` : 0,
								cursor: 'pointer',
								'&:hover': { bgcolor: DESK.primaryTint },
							}}
						>
							<Typography sx={{ fontSize: '14px', color: DESK.ink }}>
								<b>{s.hit}</b>
								{s.rest}
							</Typography>
							{!!s.meta && <Typography sx={{ fontSize: '12px', color: DESK.muted }}>{s.meta}</Typography>}
						</Box>
					))}
				</Box>
			)}
			{noHit && !full && (
				<Box
					component="button"
					type="button"
					onClick={() => add(typed)}
					sx={{
						mt: 1,
						width: '100%',
						px: 1.5,
						py: 1,
						textAlign: 'left',
						bgcolor: 'transparent',
						border: `1px dashed ${DESK.field}`,
						borderRadius: '8px',
						color: DESK.primary,
						fontWeight: 700,
						fontSize: '13px',
						cursor: 'pointer',
					}}
				>
					Add “{typed}” as typed
				</Box>
			)}

			{meds.length === 0 && !typed && (
				<Typography sx={{ mt: 1.5, fontSize: '13px', color: DESK.muted }}>
					No medicines yet. Search above to add one.
				</Typography>
			)}

			{meds.map((m) => {
				const custom = customs[m.id]
				const known = [...RX_DURATIONS, CUSTOM_DURATION]
				const selectValue = custom ? CUSTOM_DURATION : known.includes(m.duration) ? m.duration : CUSTOM_DURATION
				return (
					<Box
						key={m.id}
						sx={{ mt: 1.5, p: 1.5, border: '1px solid', borderColor: DESK.line, borderRadius: '8px' }}
					>
						<Box sx={{ display: 'flex', justifyContent: 'space-between', gap: 1 }}>
							<Box sx={{ minWidth: 0 }}>
								<Typography sx={{ fontWeight: 800, fontSize: '14px', color: DESK.ink }}>
									{m.name}
								</Typography>
								<Typography sx={{ fontSize: '13px', fontWeight: 700, color: DESK.primary }}>
									{dosePattern(m.doses)}
								</Typography>
							</Box>
							<IconButton
								size="small"
								onClick={() => onChange(meds.filter((x) => x.id !== m.id))}
								aria-label={`Remove ${m.name}`}
							>
								<CloseIcon sx={{ fontSize: 18 }} />
							</IconButton>
						</Box>

						<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 1, mt: 1 }}>
							{RX_TIMES.map((t) => {
								const dose = m.doses[t.id]
								const on = dose > 0
								const change = (direction: 1 | -1) =>
									patch(m.id, { doses: { ...m.doses, [t.id]: stepDose(dose, direction) } })
								return (
									<Box
										key={t.id}
										sx={{
											textAlign: 'center',
											py: 0.75,
											border: '1px solid',
											borderColor: on ? DESK.primary : DESK.line,
											bgcolor: on ? DESK.primaryTint : DESK.raised,
											borderRadius: '8px',
										}}
									>
										<Typography
											sx={{
												fontSize: '11px',
												fontWeight: 700,
												color: on ? DESK.primary : DESK.muted,
											}}
										>
											{t.label}
										</Typography>
										<Box
											sx={{
												display: 'flex',
												alignItems: 'center',
												justifyContent: 'center',
												gap: 0.5,
											}}
										>
											<IconButton
												size="small"
												onClick={() => change(-1)}
												disabled={dose <= 0}
												aria-label={`Less ${t.label.toLowerCase()} dose`}
											>
												<RemoveIcon sx={{ fontSize: 16 }} />
											</IconButton>
											<Typography
												sx={{
													minWidth: 34,
													fontWeight: 800,
													fontSize: '14px',
													color: on ? DESK.ink : DESK.fainter,
												}}
											>
												{doseText(dose)}
											</Typography>
											<IconButton
												size="small"
												onClick={() => change(1)}
												disabled={dose >= DOSE_MAX}
												aria-label={`More ${t.label.toLowerCase()} dose`}
											>
												<AddIcon sx={{ fontSize: 16 }} />
											</IconButton>
										</Box>
									</Box>
								)
							})}
						</Box>

						<Box sx={{ display: 'flex', gap: 1, mt: 1, alignItems: 'center', flexWrap: 'wrap' }}>
							<ToggleButtonGroup
								exclusive
								size="small"
								value={m.food}
								onChange={(_, food: RxFood | null) => food && patch(m.id, { food })}
								aria-label="Before or after food"
							>
								{RX_FOODS.map((f) => (
									<ToggleButton
										key={f}
										value={f}
										sx={{ textTransform: 'none', fontSize: '12px', px: 1.5 }}
									>
										{f}
									</ToggleButton>
								))}
							</ToggleButtonGroup>
							<TextField
								select
								size="small"
								value={selectValue}
								onChange={(e) => pickDuration(m, e.target.value)}
								sx={{ minWidth: 130 }}
								aria-label="Duration"
							>
								{known.map((d) => (
									<MenuItem key={d} value={d}>
										{d}
									</MenuItem>
								))}
							</TextField>
							{custom && (
								<>
									<TextField
										size="small"
										value={custom.count}
										onChange={(e) =>
											applyCustom(
												m.id,
												e.target.value.replace(/\D/g, '').slice(0, 3),
												custom.unit
											)
										}
										sx={{ width: 70 }}
										slotProps={{ htmlInput: { inputMode: 'numeric', 'aria-label': 'Number' } }}
									/>
									<ToggleButtonGroup
										exclusive
										size="small"
										value={custom.unit}
										onChange={(_, unit: DurationUnit | null) =>
											unit && applyCustom(m.id, custom.count, unit)
										}
									>
										{DURATION_UNITS.map((u) => (
											<ToggleButton
												key={u.id}
												value={u.id}
												sx={{ textTransform: 'none', fontSize: '12px', px: 1.25 }}
											>
												{u.label}
											</ToggleButton>
										))}
									</ToggleButtonGroup>
								</>
							)}
						</Box>
					</Box>
				)
			})}
		</Box>
	)
}
