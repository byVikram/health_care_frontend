// The partner's home: free beds and ventilators now, each bed type, and what families see.
import { Box } from '@mui/material'
import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import DeskButton from '../../../components/common/Button/DeskButton'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import { ROUTES } from '../../../constants/routes'
import { fetchMyIcuHospital } from '../../../services/icuService'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { BED_INFO, BED_TYPES, bedLevel, placeOf } from '../icuFormat'
import { Card, CardTitle, LevelPill } from '../IcuParts'
import { bedsOf } from './bedDraft'
import FamilyPreview from './FamilyPreview'
import { useIcuHospital } from './useIcuHospital'

const COLUMNS = { xs: '1fr 56px auto', sm: '1.4fr 1.2fr 80px 130px' }

function Stat({ label, value, unit, note }: { label: string; value: string; unit?: string; note: string }) {
	return (
		<Card sx={{ flex: '1 1 200px' }}>
			<Box sx={{ fontSize: 12, fontWeight: 800, color: DESK.muted, letterSpacing: '0.04em' }}>{label}</Box>
			<Box sx={{ mt: '6px', display: 'flex', alignItems: 'baseline', gap: '8px' }}>
				<Box sx={{ fontSize: unit ? 34 : 24, lineHeight: '42px', fontWeight: 800 }}>{value}</Box>
				{unit && <Box sx={{ color: DESK.muted }}>{unit}</Box>}
			</Box>
			<Box sx={{ fontSize: 13, color: DESK.muted }}>{note}</Box>
		</Card>
	)
}

export default function IcuBedsPage() {
	const { hospital, setHospital } = useIcuHospital()
	const navigate = useNavigate()
	const location = useLocation()
	const [saved] = useState(() => !!(location.state as { saved?: boolean } | null)?.saved)
	const beds = bedsOf(hospital)

	// "Updated x min ago" and an approval made meanwhile show without a reload
	useEffect(() => {
		let active = true
		const refresh = async () => {
			try {
				const data = await fetchMyIcuHospital()
				if (active) setHospital(data)
			} catch {
				// the numbers already on screen stay
			}
		}
		refresh()
		const timer = window.setInterval(refresh, 60_000)
		return () => {
			active = false
			window.clearInterval(timer)
		}
	}, [setHospital])

	// the banner is for the visit right after a save, not for a reload
	useEffect(() => {
		if (location.state) navigate(location.pathname, { replace: true, state: null })
	}, [location.pathname, location.state, navigate])

	const notice = !hospital.is_complete
		? {
				title: 'Add your hospital details',
				text: 'Families see your hospital once its details are complete and our team has verified it.',
			}
		: hospital.verification_status !== 'approved'
			? {
					title:
						hospital.verification_status === 'pending'
							? 'Verification in progress'
							: 'Our team asked for changes',
					text: 'Upload your hospital registration and ICU licence. Families see your beds after approval.',
				}
			: null

	return (
		<>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '12px', alignItems: 'flex-start', mb: '18px' }}>
				<Box sx={{ flexGrow: 1 }}>
					<Box component="h1" sx={{ m: 0, fontSize: 30, fontWeight: 800 }}>
						ICU beds
					</Box>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: '6px', color: DESK.muted }}>
						<DeskIcon d={DESK_ICONS.pin} size={15} />
						{[hospital.name, placeOf(hospital)].filter(Boolean).join(' · ')}
					</Box>
				</Box>
				<DeskButton
					label="Update availability"
					kind="primary"
					fullWidth={false}
					onClick={() => navigate(ROUTES.ICU.PARTNER_UPDATE)}
				/>
			</Box>

			{saved && (
				<Box
					role="status"
					sx={{
						mb: '18px',
						p: '16px 20px',
						borderRadius: '14px',
						bgcolor: DESK.successSoft,
						color: DESK.success,
					}}
				>
					<Box sx={{ fontWeight: 800 }}>Availability updated</Box>
					<Box sx={{ fontSize: 13, color: DESK.inkSoft }}>
						{hospital.is_listed
							? 'Families now see the new numbers.'
							: 'Families see them once your hospital is live.'}
					</Box>
				</Box>
			)}

			{notice && (
				<Box
					sx={{
						mb: '18px',
						p: '16px 20px',
						borderRadius: '14px',
						bgcolor: DESK.warningSoft,
						display: 'flex',
						flexWrap: 'wrap',
						alignItems: 'center',
						gap: '12px',
					}}
				>
					<Box sx={{ flexGrow: 1 }}>
						<Box sx={{ fontWeight: 800, color: DESK.warning }}>{notice.title}</Box>
						<Box sx={{ fontSize: 13, color: DESK.inkSoft }}>{notice.text}</Box>
					</Box>
					<DeskButton
						label={hospital.is_complete ? 'Documents' : 'Add details'}
						fullWidth={false}
						onClick={() =>
							navigate(
								`${ROUTES.ICU.PARTNER_PROFILE}?section=${hospital.is_complete ? 'documents' : 'details'}`
							)
						}
					/>
				</Box>
			)}

			<Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', lg: '1fr 404px' }, gap: '24px' }}>
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '24px', minWidth: 0 }}>
					<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '16px' }}>
						<Stat
							label="ICU BEDS FREE NOW"
							value={String(hospital.total_free)}
							unit="beds free"
							note={`across ${BED_TYPES.length} bed types`}
						/>
						<Stat
							label="VENTILATORS FREE"
							value={String(hospital.ventilators_free)}
							unit="free"
							note="across all ICU units"
						/>
						<Stat
							label="NEW ADMISSIONS"
							value={hospital.accepting_admissions ? 'Accepting' : 'Not accepting'}
							note={
								hospital.accepting_admissions
									? 'Families can call to ask for a bed'
									: 'Families see “Not accepting now”'
							}
						/>
					</Box>

					<Card sx={{ p: 0, overflow: 'hidden' }}>
						<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px', p: '20px' }}>
							<Box sx={{ flexGrow: 1 }}>
								<CardTitle>By bed type</CardTitle>
							</Box>
							<Box sx={{ fontSize: 13, color: DESK.muted }}>
								Default bed types · you only update the free count
							</Box>
						</Box>
						<Box
							sx={{
								display: 'grid',
								gridTemplateColumns: COLUMNS,
								gap: '12px',
								px: '20px',
								py: '10px',
								bgcolor: DESK.page,
								fontSize: 12,
								fontWeight: 800,
								color: DESK.muted,
							}}
						>
							<span>Bed type</span>
							<Box component="span" sx={{ display: { xs: 'none', sm: 'block' } }}>
								For
							</Box>
							<span>Free now</span>
							<span>Shown to families as</span>
						</Box>
						{BED_TYPES.map((type) => (
							<Box
								key={type}
								sx={{
									display: 'grid',
									gridTemplateColumns: COLUMNS,
									gap: '12px',
									alignItems: 'center',
									px: '20px',
									minHeight: 58,
									borderTop: `1px solid ${DESK.lineSoft}`,
								}}
							>
								<Box sx={{ fontWeight: 800 }}>{BED_INFO[type].name}</Box>
								<Box sx={{ display: { xs: 'none', sm: 'block' }, color: DESK.muted, fontSize: 14 }}>
									{BED_INFO[type].partnerHint}
								</Box>
								<Box sx={{ fontSize: 20, fontWeight: 800, color: bedLevel(beds[type]).fg }}>
									{beds[type]}
								</Box>
								<Box>
									<LevelPill free={beds[type]} />
								</Box>
							</Box>
						))}
					</Card>
				</Box>

				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px', minWidth: 0 }}>
					<FamilyPreview
						beds={beds}
						ventilators={hospital.ventilators_free}
						accepting={hospital.accepting_admissions}
					/>
					<Card sx={{ bgcolor: DESK.primaryTint, boxShadow: 'none' }}>
						<Box sx={{ fontWeight: 800 }}>Keep it accurate</Box>
						<Box sx={{ mt: '6px', fontSize: 13, color: DESK.inkSoft }}>
							Update after every admission or discharge. If you don’t update for 6 hours, families are
							told to call and confirm before they travel.
						</Box>
					</Card>
				</Box>
			</Box>
		</>
	)
}
