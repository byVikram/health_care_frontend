// "Update availability": set how many beds of each type are free right now, the ventilators and whether new admissions are
// taken. Nothing is sent until "Save & update".
import { Box } from '@mui/material'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import DeskButton from '../../../components/common/Button/DeskButton'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import AppSwitch from '../../../components/common/Switch/AppSwitch'
import { ROUTES } from '../../../constants/routes'
import { icuErrorMessage, saveIcuAvailability, type BedType } from '../../../services/icuService'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { BED_INFO, BED_TYPES, bedLevel } from '../icuFormat'
import { Card, CardTitle, LevelPill } from '../IcuParts'
import { bedsOf } from './bedDraft'
import FamilyPreview from './FamilyPreview'
import { useIcuHospital } from './useIcuHospital'

const MAX = 999

const stepSx = {
	width: 48,
	height: 48,
	borderRadius: '10px',
	border: `1px solid ${DESK.lineStrong}`,
	bgcolor: DESK.raised,
	color: DESK.ink,
	fontSize: 20,
	cursor: 'pointer',
	'&:disabled': { color: DESK.fainter, cursor: 'default' },
} as const

function Stepper({
	label,
	value,
	ink,
	onChange,
}: {
	label: string
	value: number
	ink: string
	onChange: (value: number) => void
}) {
	const set = (next: number) => onChange(Math.min(MAX, Math.max(0, next)))
	return (
		<Box sx={{ display: 'flex', gap: '10px' }}>
			<Box
				component="button"
				type="button"
				aria-label={`One less: ${label}`}
				disabled={value <= 0}
				onClick={() => set(value - 1)}
				sx={stepSx}
			>
				−
			</Box>
			<Box
				component="input"
				inputMode="numeric"
				aria-label={`${label} free`}
				value={value}
				onFocus={(e: React.FocusEvent<HTMLInputElement>) => e.target.select()}
				onChange={(e: React.ChangeEvent<HTMLInputElement>) => set(Number(e.target.value.replace(/\D/g, '')))}
				sx={{
					width: 64,
					height: 48,
					boxSizing: 'border-box',
					textAlign: 'center',
					borderRadius: '10px',
					border: `1px solid ${DESK.lineStrong}`,
					bgcolor: DESK.raised,
					color: ink,
					font: 'inherit',
					fontSize: 20,
					fontWeight: 800,
				}}
			/>
			<Box
				component="button"
				type="button"
				aria-label={`One more: ${label}`}
				disabled={value >= MAX}
				onClick={() => set(value + 1)}
				sx={stepSx}
			>
				+
			</Box>
		</Box>
	)
}

export default function IcuUpdatePage() {
	const { hospital, setHospital } = useIcuHospital()
	const navigate = useNavigate()
	// what was saved when the page opened; typing changes the draft only
	const [was] = useState(() => ({
		beds: bedsOf(hospital),
		ventilators: hospital.ventilators_free,
		accepting: hospital.accepting_admissions,
	}))
	const [beds, setBeds] = useState<Record<BedType, number>>(was.beds)
	const [ventilators, setVentilators] = useState(was.ventilators)
	const [accepting, setAccepting] = useState(was.accepting)
	const [saving, setSaving] = useState(false)

	const changes =
		BED_TYPES.filter((type) => beds[type] !== was.beds[type]).length +
		(ventilators !== was.ventilators ? 1 : 0) +
		(accepting !== was.accepting ? 1 : 0)
	const total = BED_TYPES.reduce((sum, type) => sum + beds[type], 0)
	// the first save puts the hospital on the list, even when nothing was changed
	const canSave = changes > 0 || hospital.updated_minutes_ago == null
	const back = () => navigate(ROUTES.ICU.PARTNER_BEDS)

	const save = async () => {
		setSaving(true)
		try {
			setHospital(
				await saveIcuAvailability({ beds, ventilators_free: ventilators, accepting_admissions: accepting })
			)
			navigate(ROUTES.ICU.PARTNER_BEDS, { state: { saved: true } })
		} catch (e) {
			toast.error(icuErrorMessage(e, 'The numbers were not saved. Please try again.'))
		} finally {
			setSaving(false)
		}
	}

	return (
		<>
			<Box sx={{ display: 'flex', alignItems: 'center', gap: '16px', mb: '20px' }}>
				<Box component="button" type="button" aria-label="Back to ICU beds" onClick={back} sx={stepSx}>
					<DeskIcon d={DESK_ICONS.chevronLeft} size={18} />
				</Box>
				<Box>
					<Box component="h1" sx={{ m: 0, fontSize: 28, fontWeight: 800 }}>
						Update availability
					</Box>
					<Box sx={{ color: DESK.muted }}>
						Set how many beds are free right now. Families see the new numbers as soon as you save.
					</Box>
				</Box>
			</Box>

			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 404px' }, gap: '24px' }}>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px', minWidth: 0 }}>
					<Card sx={{ p: 0, overflow: 'hidden' }}>
						<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px', p: '20px' }}>
							<Box sx={{ flexGrow: 1 }}>
								<CardTitle>Free beds by type</CardTitle>
							</Box>
							<Box sx={{ fontSize: 13, color: DESK.muted }}>Use − and + or type a number</Box>
						</Box>
						{BED_TYPES.map((type) => {
							const changed = beds[type] !== was.beds[type]
							return (
								<Box
									key={type}
									sx={{
										display: 'flex',
										flexWrap: 'wrap',
										alignItems: 'center',
										gap: '16px',
										px: '20px',
										py: '12px',
										borderTop: `1px solid ${DESK.lineSoft}`,
										bgcolor: changed ? DESK.primaryTint : 'transparent',
									}}
								>
									<Box sx={{ flex: '1 1 180px' }}>
										<Box sx={{ fontWeight: 800 }}>{BED_INFO[type].name}</Box>
										<Box sx={{ fontSize: 13, color: DESK.muted }}>
											{BED_INFO[type].partnerHint}
											{changed && (
												<Box component="b" sx={{ color: DESK.info }}>
													{' '}
													· was {was.beds[type]}
												</Box>
											)}
										</Box>
									</Box>
									<LevelPill free={beds[type]} />
									<Stepper
										label={BED_INFO[type].name}
										value={beds[type]}
										ink={bedLevel(beds[type]).fg}
										onChange={(value) => setBeds((current) => ({ ...current, [type]: value }))}
									/>
								</Box>
							)
						})}
					</Card>

					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '18px' }}>
						<Card sx={{ flex: '1 1 340px', display: 'flex', alignItems: 'center', gap: '12px' }}>
							<Box sx={{ flexGrow: 1 }}>
								<Box sx={{ fontWeight: 800 }}>Ventilators free</Box>
								<Box sx={{ fontSize: 13, color: DESK.muted }}>Across all ICU units</Box>
							</Box>
							<Stepper label="Ventilators" value={ventilators} ink={DESK.ink} onChange={setVentilators} />
						</Card>
						<Card sx={{ flex: '1 1 340px', display: 'flex', alignItems: 'center', gap: '12px' }}>
							<Box sx={{ flexGrow: 1 }}>
								<Box sx={{ fontWeight: 800 }}>Accepting new admissions</Box>
								<Box sx={{ fontSize: 13, color: DESK.muted }}>
									Turn off to show “Not accepting now”, even if beds are free
								</Box>
							</Box>
							<AppSwitch
								checked={accepting}
								onChange={(e) => setAccepting(e.target.checked)}
								slotProps={{ input: { 'aria-label': 'Accepting new admissions' } }}
							/>
						</Card>
					</Box>
				</Box>

				<Box sx={{ minWidth: 0 }}>
					<FamilyPreview beds={beds} ventilators={ventilators} accepting={accepting} />
				</Box>
			</Box>

			<Box
				sx={{
					position: 'sticky',
					bottom: 0,
					zIndex: 2,
					mt: '20px',
					p: '16px 20px',
					display: 'flex',
					flexWrap: 'wrap',
					alignItems: 'center',
					gap: '12px',
					bgcolor: DESK.raised,
					border: `1px solid ${DESK.line}`,
					borderRadius: '14px',
					boxShadow: DESK.shadowMenu,
				}}
			>
				<Box sx={{ flexGrow: 1 }}>
					<Box sx={{ fontWeight: 800 }}>
						{changes ? `${changes} change${changes > 1 ? 's' : ''} to save` : 'No changes yet'}
					</Box>
					<Box sx={{ fontSize: 13, color: DESK.muted }}>
						{total} ICU beds free · {ventilators} ventilators
					</Box>
				</Box>
				<DeskButton label="Cancel" fullWidth={false} onClick={back} />
				<DeskButton
					label="Save & update"
					kind="primary"
					fullWidth={false}
					loading={saving}
					disabled={!canSave}
					onClick={save}
				/>
			</Box>
		</>
	)
}
